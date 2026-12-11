/**
 * Reel-GTA6CabellPart3: La física del cabell al GTA 6 explicada amb Física de Batxillerat:
 * Sistema de molles acoblades, Llei de Hooke (F_e = -k · Δx), el desastre del Moviment
 * Harmònic Simple pur (conservació d'energia → rebot infinit) i la força d'amortiment
 * o fregament proporcional a la velocitat (F_total = -k · Δx - b · v).
 * Estètica v2: clips reals de GTA 6 / GTA clàssics retallats al fotograma exacte del que
 * es diu en cada segon + simulacions físiques vectorials neó sobreposades damunt dels clips.
 * Bucle perfecte cap al fotograma 0 ("L'escena que va deixar mig món amb la boca oberta...").
 */
import React, {useMemo} from "react";
import {AbsoluteFill, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import {Circle} from "@remotion/shapes";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, easeOutCubic, easeInCubic,
  Character, CabraExplica, FollowCTA, Prop, StoryScene, MathScene, Captions, Flash,
  ReelStageV2, Odometer, Tex, FormulaBox, STORY_FONT,
  type Ctx, type Sfx, type ExprKey, type Expression,
} from "./lib/reelKit";

// ───────────── claus temporals (derivades de src/generated/timing.json · 87.02s) ─────────────
const KEY_SPEC = {
  tiroteig: ["tiroteig", 3.64, 4.16],
  mou: ["mou", 4.90, 5.16],
  cabell: ["cabell", 5.56, 6.16],
  secret: ["secret", 6.50, 6.80],
  formula: ["formula", 7.26, 7.84],
  batxillerat: ["batxillerat", 9.50, 9.90],
  gravada: ["gravada", 12.25, 12.65],
  consola: ["consola", 13.21, 13.73],
  molles: ["molles", 15.99, 16.39],
  formula2: ["formula", 18.42, 18.82],
  desastre: ["desastre", 20.87, 21.39],
  playmobil: ["playmobil", 26.33, 26.72],
  centMil: ["100.000", 28.12, 28.52],
  impossible: ["impossible", 29.52, 29.82],
  divideix: ["divideix", 31.48, 32.02],
  molles2: ["molles", 35.58, 35.96],
  hooke: ["hooke", 37.16, 37.38],
  forca: ["forca", 39.47, 39.67],
  rigidesa: ["rigidesa", 41.63, 42.13],
  estirament: ["estirament", 43.09, 43.63],
  descapotable: ["descapotable", 45.62, 46.16],
  nus: ["nus", 46.74, 46.96],
  viatja: ["viatja", 49.20, 49.60],
  desastre2: ["desastre", 52.91, 53.35],
  harmonic: ["harmonic", 55.88, 56.24],
  conserva: ["conserva", 58.05, 58.57],
  botant: ["botant", 60.73, 61.17],
  infinit: ["infinit", 62.43, 62.79],
  consola2: ["consola", 63.70, 64.16],
  amortiment: ["amortiment", 65.46, 66.04],
  velocitat: ["velocitat", 67.52, 68.02],
  equacio: ["equacio", 68.67, 69.13],
  dissipant: ["dissipant", 69.94, 70.36],
  espatlles: ["espatlles", 73.00, 73.42],
  selectivitat: ["selectivitat", 77.83, 78.33],
  policia: ["policia", 79.15, 79.57],
  amagat: ["amagat", 81.57, 81.87],
  part4: ["4", 83.60, 83.86],
  segueix: ["segueix-me", 84.14, 84.42],
  saps: ["saps", 86.04, 86.36],
} as const;

const KEYWORDS = new Set([
  "GTA", "6", "tiroteig", "cabell", "secret", "fórmula", "Física", "Batxillerat",
  "animació", "gravada", "consola", "cabellera", "molles", "invisibles", "desastre",
  "rígid", "Playmobil", "100.000", "impossible", "divideix", "segments", "Hooke",
  "elàstica", "rigidesa", "estirament", "descapotable", "nus", "tensió", "viatja",
  "harmònic", "energia", "conserva", "botant", "infinit", "amortiment", "fregament",
  "velocitat", "equació", "dissipant", "espatlles", "càlcul", "Matemàtiques",
  "Selectivitat", "policia", "vist", "amagat", "4", "Segueix-me", "saps",
]);

type Keys = Record<keyof typeof KEY_SPEC & string, number>;
type Cx = Ctx<Keys>;

/** Talls d'escena exactes de src/generated/timing.json (87.02s). */
const P = {
  p1: 0.0,
  p2: 6.15,
  p3: 10.04,
  p4: 17.08,
  p5: 23.55,
  p6: 30.13,
  p7: 38.34,
  p8: 43.87,
  p9: 52.44,
  p10: 57.27,
  p11: 62.86,
  p12: 68.12,
  p13: 73.37,
  p14: 82.38,
  p15: 85.39,
  end: 87.02,
} as const;

const buildSfx = (K: Keys): Sfx[] => [
  // Bloc 1: Hook + Misteri de les molles
  {file: "alert", at: K.tiroteig, vol: 0.88},
  {file: "whoosh", at: K.mou, vol: 0.86},
  {file: "impact", at: K.cabell, vol: 0.94},
  {file: "pop", at: K.secret, vol: 0.86},
  {file: "click", at: K.formula, vol: 0.84},
  {file: "impact", at: K.batxillerat, vol: 0.92},
  {file: "alert", at: K.gravada, vol: 0.88},
  {file: "keyboard", at: K.consola, vol: 0.84},
  {file: "pop", at: K.molles, vol: 0.9},
  {file: "click", at: K.formula2, vol: 0.84},
  {file: "alert", at: K.desastre, vol: 0.92},
  // Bloc 2: Playmobil vs. Cadena de molles + Llei de Hooke
  {file: "pop", at: K.playmobil, vol: 0.9},
  {file: "click", at: K.centMil, vol: 0.86},
  {file: "alert", at: K.impossible, vol: 0.92},
  {file: "swipe", at: K.divideix, vol: 0.86},
  {file: "pop", at: K.molles2, vol: 0.88},
  {file: "impact", at: K.hooke, vol: 0.94},
  {file: "pop", at: K.forca, vol: 0.86},
  {file: "click", at: K.rigidesa, vol: 0.86},
  {file: "whoosh", at: K.estirament, vol: 0.88},
  {file: "whoosh", at: K.descapotable, vol: 0.88},
  {file: "pop", at: K.nus, vol: 0.86},
  {file: "swipe", at: K.viatja, vol: 0.9},
  // Bloc 3: El desastre del MHS infinit + Amortiment (-b·v)
  {file: "alert", at: K.desastre2, vol: 0.9},
  {file: "impact", at: K.harmonic, vol: 0.94},
  {file: "pop", at: K.conserva, vol: 0.86},
  {file: "whoosh", at: K.botant, vol: 0.88},
  {file: "alert", at: K.infinit, vol: 0.94},
  {file: "keyboard", at: K.consola2, vol: 0.84},
  {file: "impact", at: K.amortiment, vol: 0.94},
  {file: "whoosh", at: K.velocitat, vol: 0.86},
  {file: "click", at: K.equacio, vol: 0.86},
  {file: "whoosh", at: K.dissipant, vol: 0.88},
  {file: "pop", at: K.espatlles, vol: 0.88},
  // Bloc 4: Cliffhanger Part 4 (Policia) + CTA + Bucle
  {file: "pop", at: K.selectivitat, vol: 0.88},
  {file: "alert", at: K.policia, vol: 0.92},
  {file: "whoosh", at: K.amagat, vol: 0.88},
  {file: "pop", at: K.part4, vol: 0.9},
  {file: "click", at: K.segueix, vol: 0.95, rate: 1.15},
  {file: "whoosh", at: K.saps, vol: 0.88},
];

// ───────────── helpers visuals i de vídeo ─────────────
const RED = "#FF3B5C";
const GREEN = "#5CFF9D";
const E = (...a: Array<[number, Expression]>): ExprKey[] => a.map(([at, e]) => ({at, e}));

const Live: React.FC<{c: Cx; children: (cc: Cx) => React.ReactNode}> = ({c, children}) => {
  const f = useCurrentFrame();
  return <>{children({...c, frame: f, t: f / c.fps})}</>;
};

const Streak: React.FC<{c: Cx; lag?: number; layers?: number; op?: number; children: (cc: Cx) => React.ReactNode}> = ({
  c, lag = 1.1, layers = 5, op = 0.42, children,
}) => (
  <Trail lagInFrames={lag} layers={layers} trailOpacity={op}><Live c={c}>{children}</Live></Trail>
);

/** Genera un path SVG de molla helicoïdal en ziga-zaga entre (x1, y1) i (x2, y2). */
const springPath = (x1: number, y1: number, x2: number, y2: number, coils = 6, amp = 16): string => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const steps = coils * 2;
  let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  for (let i = 1; i <= steps; i++) {
    const u = i / (steps + 1);
    const side = i % 2 === 1 ? 1 : -1;
    const px = x1 + dx * u + nx * amp * side;
    const py = y1 + dy * u + ny * amp * side;
    d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  d += ` L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  return d;
};

/** Vídeo 16:9 enfocat amb precisió al punt (fx, fy) ∈ [0..1]×[0..1] i retallat entre startFromS i clipEndS. */
const FocusClip: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number;
  fx?: number; fy?: number; zoom?: number; tx?: number; ty?: number;
  startFromS?: number; clipEndS?: number; darken?: number; opacity?: number;
  fadeIn?: number; fadeOut?: number;
}> = ({
  c, file, from, to, clipDurS, fx = 0.5, fy = 0.4, zoom = 1.12, tx = W / 2, ty = H / 2,
  startFromS = 0, clipEndS, darken = 0.14, opacity = 1, fadeIn = 0.08, fadeOut = 0.1,
}) => {
  const vis = win(c.t, from, to, fadeIn, fadeOut);
  if (vis <= 0.005) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.16) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(12, Math.floor((effectiveEnd - startFromS - 0.05) * c.fps));
  const startF = Math.round(startFromS * c.fps);
  const vw = (H * 16) / 9;
  const vh = H;
  const sw = vw * zoom;
  const sh = vh * zoom;
  const left = clamp(tx - fx * sw, W - sw, 0);
  const top = clamp(ty - fy * sh, H - sh, 0);
  return (
    <AbsoluteFill style={{opacity: vis * opacity, overflow: "hidden"}}>
      <Sequence from={fromF} durationInFrames={durF} layout="none">
        <Loop durationInFrames={loopF}>
          <div style={{position: "absolute", left, top, width: sw, height: sh}}>
            <OffthreadVideo
              src={staticFile(`media/gta6/${file}`)}
              startFrom={startF}
              muted
              style={{width: "100%", height: "100%", objectFit: "fill"}}
            />
          </div>
        </Loop>
      </Sequence>
      {darken > 0 ? (
        <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(7,9,14,${darken + 0.22}) 0%, rgba(7,9,14,${darken * 0.22}) 32%, rgba(7,9,14,${darken * 0.25}) 72%, rgba(7,9,14,${darken + 0.25}) 100%)`}} />
      ) : null}
    </AbsoluteFill>
  );
};

const HudVideo: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number; label: string;
  startFromS?: number; clipEndS?: number; objectPosition?: string;
  x?: number; y?: number; w?: number; h?: number; accent?: string;
}> = ({
  c, file, from, to, clipDurS, label, startFromS = 0, clipEndS,
  objectPosition = "50% 35%", x = 76, y = 400, w = W - 152, h = 360, accent = C.cyan,
}) => {
  const vis = win(c.t, from, to, 0.14, 0.14);
  if (vis <= 0.01) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.16) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(12, Math.floor((effectiveEnd - startFromS - 0.05) * c.fps));
  const startF = Math.round(startFromS * c.fps);
  const s = 0.94 + 0.06 * clamp(sp(c, from));
  return (
    <div style={{
      position: "absolute", left: x, top: y, width: w, height: h,
      borderRadius: 26, overflow: "hidden", opacity: vis,
      border: `3px solid ${accent}AA`, background: "#060B14",
      boxShadow: `0 18px 46px rgba(0,0,0,0.68), 0 0 32px ${accent}33`,
      transform: `scale(${s})`,
    }}>
      <Sequence from={fromF} durationInFrames={durF} layout="none">
        <Loop durationInFrames={loopF}>
          <OffthreadVideo
            src={staticFile(`media/gta6/${file}`)}
            startFrom={startF}
            muted
            style={{width: "100%", height: "100%", objectFit: "cover", objectPosition}}
          />
        </Loop>
      </Sequence>
      <div style={{
        position: "absolute", top: 12, left: 14, padding: "6px 14px", borderRadius: 12,
        background: "rgba(7,9,14,0.86)", border: `2px solid ${accent}AA`,
        fontFamily: MONO, fontSize: 20, fontWeight: 800, color: accent, letterSpacing: 1.2,
      }}>
        ● {label}
      </div>
    </div>
  );
};

const PillTag: React.FC<{
  c: Cx; at: number; until?: number; x?: number; y: number; text: string;
  bg?: string; color?: string; size?: number; rot?: number; border?: string;
}> = ({c, at, until = Infinity, x = W / 2, y, text, bg = "rgba(7,9,14,0.88)", color = "#FFFFFF", size = 38, rot = 0, border = C.cyan}) => {
  const o = win(c.t, at, until, 0.08, 0.14);
  if (o <= 0.01) return null;
  const s = clamp(sp(c, at));
  return (
    <div style={{
      position: "absolute", left: x, top: y, opacity: o,
      transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.68 + 0.32 * s})`,
      background: bg, color, border: `3.5px solid ${border}`, borderRadius: 22,
      padding: "13px 28px", fontFamily: STORY_FONT, fontWeight: 900, fontSize: size,
      letterSpacing: 0.6, whiteSpace: "nowrap",
      boxShadow: `0 12px 32px rgba(0,0,0,0.52), 0 0 26px ${border}44`,
    }}>
      {text}
    </div>
  );
};

const MathCard: React.FC<{
  c: Cx; at: number; until?: number; y: number; latex: string; label?: string;
  color?: string; size?: number;
}> = ({c, at, until = Infinity, y, latex, label, color = C.cyan, size = 56}) => {
  const o = win(c.t, at, until, 0.1, 0.14);
  if (o <= 0.01) return null;
  const s = 0.86 + 0.14 * clamp(sp(c, at));
  return (
    <FormulaBox y={y} opacity={o} scale={s} border={`${color}AA`}>
      <div style={{display: "flex", flexDirection: "column", alignItems: "center", gap: 10}}>
        {label ? (
          <div style={{fontFamily: MONO, fontSize: 21, fontWeight: 900, color, letterSpacing: 1.2}}>
            {label}
          </div>
        ) : null}
        <Tex tex={latex} size={size} color="#FFFFFF" glow={color} />
      </div>
    </FormulaBox>
  );
};

// ═════════════════ BLOC 1 · HOOK DEL CABELL + MISTERI DE LES MOLLES ═════════════════

const P1: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutHair = 4.20; // Just després de "no és cap tiroteig:" (4.16s), entra "és com es mou aquest cabell"
  const stampP = prog(t, K.tiroteig - 0.08, K.tiroteig + 0.22, easeOutCubic);
  const hairArc = "M 610 530 C 730 580 820 720 845 920";
  const arcEv = evolvePath(prog(t, cutHair + 0.1, P.p2 - 0.1, easeOutCubic), hairArc);
  return (
    <>
      <StoryScene c={c} from={P.p1} to={P.p2} backdrop="city-day" zoom={[1.0, 1.05]} punch={[K.tiroteig, K.mou, K.cabell]} enter="cut" exit="cut">
        {/* Sub-tall 1 (0.00 - 4.20s): Tiroteig real a peu al GTA 6 mentre diu "no és cap tiroteig" */}
        <FocusClip
          c={c} file="gameplay_police_on_foot_sight.mp4" from={P.p1} to={cutHair}
          clipDurS={11.0} startFromS={2.0} clipEndS={6.2} fx={0.48} fy={0.46} zoom={1.08} darken={0.16}
          fadeIn={0.02} fadeOut={0.04}
        />
        {t < cutHair && t >= K.tiroteig - 0.1 ? (
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none", opacity: stampP}}>
            <line x1={210} y1={680} x2={210 + 660 * stampP} y2={680 + 460 * stampP} stroke={RED} strokeWidth={18} strokeLinecap="round" />
            <line x1={870} y1={680} x2={870 - 660 * stampP} y2={680 + 460 * stampP} stroke={RED} strokeWidth={18} strokeLinecap="round" />
          </svg>
        ) : null}
        <PillTag c={c} at={K.tiroteig - 0.05} until={cutHair} y={1360} text="✕ NO ÉS CAP TIROTEIG" bg="rgba(7,9,14,0.92)" color={RED} border={RED} size={44} rot={-3} />

        {/* Sub-tall 2 (4.20 - 6.15s): Tall sec 100% net a la noia del terrat girant la cabellera ("és com es mou aquest cabell") */}
        <FocusClip
          c={c} file="clip_hair_rooftop_clean.mp4" from={cutHair} to={P.p2}
          clipDurS={2.35} startFromS={0.0} clipEndS={1.95} fx={0.50} fy={0.34} zoom={1.12} darken={0.1}
          fadeIn={0.03} fadeOut={0.08}
        />
        {t >= cutHair ? (
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            <rect x={360} y={485} width={560} height={520} rx={28} fill="none" stroke={C.cyan} strokeWidth={5} strokeDasharray="16 10" opacity={0.85} />
            <path d={hairArc} fill="none" stroke={C.cyan} strokeWidth={9} strokeLinecap="round" {...arcEv} />
            <circle cx={610} cy={530} r={11} fill={C.amber} />
            <circle cx={765} cy={670} r={11} fill={C.cyan} />
            <circle cx={845} cy={920} r={11} fill={C.violet} />
          </svg>
        ) : null}
        <PillTag c={c} at={K.mou - 0.1} until={P.p2} y={1380} text="ÉS COM ES MOU AQUEST CABELL" bg="rgba(7,9,14,0.9)" color={C.cyan} border={C.cyan} size={40} />
      </StoryScene>
      <Flash c={c} at={cutHair} dur={0.16} color={C.cyan} max={0.3} />
    </>
  );
};

const P2: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const examP = prog(t, K.formula - 0.1, K.batxillerat + 0.1, easeOutCubic);
  return (
    <StoryScene c={c} from={P.p2} to={P.p3} backdrop="classroom" zoom={[1.0, 1.05]} punch={[K.secret, K.formula, K.batxillerat]} enter="cut" exit="cut">
      {/* Lucia girant el cap a contrallum amb els flocs i pèls individuals brillant al sol */}
      <FocusClip
        c={c} file="clip_hair_prison_lucia.mp4" from={P.p2} to={P.p3}
        clipDurS={3.45} startFromS={0.2} clipEndS={3.35} fx={0.46} fy={0.34} zoom={1.1} darken={0.14}
      />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        {/* Vectors subtils sobre els flocs a contrallum */}
        <path d={springPath(470, 520, 430, 760, 5, 14)} fill="none" stroke={C.cyan} strokeWidth={5} opacity={0.82} />
        <path d={springPath(540, 500, 535, 780, 5, 14)} fill="none" stroke={C.violet} strokeWidth={5} opacity={0.82} />
        <path d={springPath(605, 525, 640, 770, 5, 14)} fill="none" stroke={C.amber} strokeWidth={5} opacity={0.82} />
      </svg>
      {t >= K.formula - 0.15 ? (
        <div style={{position: "absolute", left: 0, top: lerp(320, 0, examP), width: W, height: H, opacity: examP}}>
          <Prop c={c} kind="examen" x={540} y={1340} scale={1.15} />
        </div>
      ) : null}
      <PillTag c={c} at={K.secret} until={P.p3} y={1545} text="FÍSICA DE BATXILLERAT · LLEI DE HOOKE" bg="rgba(7,9,14,0.92)" color={C.amber} border={C.violet} size={36} />
    </StoryScene>
  );
};

const P3: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutSprings = 12.72; // Just després de "cap animació gravada:" (12.65s), entra "per la teva consola, aquesta cabellera són milers de molles invisibles"
  const scanP = prog(t, cutSprings, cutSprings + 1.4, easeOutCubic);
  const sway = Math.sin((t - cutSprings) * 4.2) * 26;

  // 6 cadenes de molles sobreposades exactament damunt dels flocs laterals de la Lucia (deixant la cara neta!)
  const strands = [
    {rx: 340, ry: 490, tx: 195, ty: 1180, col: C.cyan},
    {rx: 385, ry: 470, tx: 265, ty: 1230, col: C.violet},
    {rx: 430, ry: 460, tx: 340, ty: 1210, col: C.amber},
    {rx: 475, ry: 465, tx: 405, ty: 1150, col: C.cyan},
    {rx: 880, ry: 495, tx: 945, ty: 1160, col: C.violet},
    {rx: 935, ry: 520, tx: 1005, ty: 1190, col: C.cyan},
  ];

  return (
    <StoryScene c={c} from={P.p3} to={P.p4} backdrop="room-night" mood="night" zoom={[1.0, 1.04]} punch={[K.gravada, K.consola, K.molles]} enter="cut" exit="cut">
      {/* Sub-tall 1 (10.04 - 12.72s): Lucia amb cabellera solta movent el cap ("aquí no hi ha cap animació gravada") */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={P.p3} to={cutSprings}
        clipDurS={17.0} startFromS={0.8} clipEndS={3.5} fx={0.50} fy={0.34} zoom={1.14} darken={0.14}
        fadeIn={0.04} fadeOut={0.05}
      />
      {t < cutSprings ? (
        <div style={{
          position: "absolute", left: 84, top: 1290, width: W - 168, padding: "22px 28px",
          borderRadius: 24, background: "rgba(7,9,14,0.9)", border: `3.5px solid ${RED}`,
          boxShadow: `0 16px 40px rgba(0,0,0,0.65), 0 0 28px ${RED}44`,
        }}>
          <div style={{fontFamily: MONO, fontSize: 28, fontWeight: 900, color: RED, marginBottom: 10}}>
            ✕ ANIMACIÓ PRE-GRAVADA: 0 FRAMES
          </div>
          <div style={{height: 18, borderRadius: 9, background: "#1B2234", position: "relative", overflow: "hidden"}}>
            <div style={{position: "absolute", inset: 0, border: `2px dashed ${RED}88`}} />
          </div>
        </div>
      ) : null}

      {/* Sub-tall 2 (12.72 - 17.08s): Lucia girant el cap + escàner X-Ray que dibuixa les molles damunt dels seus flocs reals */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={cutSprings} to={P.p4}
        clipDurS={17.0} startFromS={9.0} clipEndS={13.4} fx={0.50} fy={0.34} zoom={1.14} darken={0.18}
        fadeIn={0.04} fadeOut={0.08}
      />
      {t >= cutSprings ? (
        <>
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            {/* Línia làser d'escàner vertical */}
            {scanP < 0.99 ? (
              <line x1={lerp(240, 840, scanP)} y1={340} x2={lerp(240, 840, scanP)} y2={1120} stroke={C.cyan} strokeWidth={6} opacity={0.9} />
            ) : null}
            {strands.map((s, idx) => {
              const appear = clamp((scanP - idx * 0.1) / 0.35);
              if (appear <= 0.01) return null;
              const mx = (s.rx + s.tx) * 0.5 + sway * 0.55;
              const my = (s.ry + s.ty) * 0.5;
              const ex = s.tx + sway * (0.9 + (idx % 3) * 0.15);
              const ey = s.ty + Math.cos((t - cutSprings) * 5 + idx) * 14;
              const p1 = springPath(s.rx, s.ry, mx, my, 4, 13);
              const p2 = springPath(mx, my, ex, ey, 4, 15);
              return (
                <g key={idx} opacity={appear}>
                  <path d={p1} fill="none" stroke={s.col} strokeWidth={5.5} strokeLinecap="round" />
                  <path d={p2} fill="none" stroke={s.col} strokeWidth={5.5} strokeLinecap="round" />
                  <circle cx={s.rx} cy={s.ry} r={9} fill="#FFFFFF" stroke={s.col} strokeWidth={4} />
                  <circle cx={mx} cy={my} r={10} fill={C.amber} stroke="#07090E" strokeWidth={3} />
                  <circle cx={ex} cy={ey} r={11} fill={s.col} stroke="#FFFFFF" strokeWidth={3} />
                </g>
              );
            })}
          </svg>
          <Prop c={c} kind="consola" x={210} y={1420} scale={0.62} />
          <PillTag c={c} at={K.molles - 0.3} until={P.p4} x={610} y={1420} text="100.000 MOLLES INVISIBLES" bg="rgba(7,9,14,0.92)" color={C.cyan} border={C.violet} size={36} />
        </>
      ) : null}
    </StoryScene>
  );
};

const P4: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const bounce = Math.sin(t * 18) * 32;
  return (
    <StoryScene c={c} from={P.p4} to={P.p5} backdrop="classroom" zoom={[1.0, 1.05]} punch={[K.formula2, K.desastre]} enter="cut" exit="cut">
      <HudVideo
        c={c} file="clip_hair_mud_girl.mp4" from={P.p4} to={P.p5}
        clipDurS={2.18} startFromS={0.1} clipEndS={2.15} y={375} h={430}
        label="FÓRMULA DE CLASSE SOLA → DESASTRE FÍSIC" accent={RED}
      />
      {/* Molles vermelles descontrolades sobreposades a les dues cues de la noia del clip HUD */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <path d={springPath(390, 510, 340, 680 + bounce, 5, 18)} fill="none" stroke={RED} strokeWidth={6} />
        <path d={springPath(670, 510, 720, 680 - bounce, 5, 18)} fill="none" stroke={RED} strokeWidth={6} />
        <circle cx={340} cy={680 + bounce} r={12} fill={RED} stroke="#FFFFFF" strokeWidth={3} />
        <circle cx={720} cy={680 - bounce} r={12} fill={RED} stroke="#FFFFFF" strokeWidth={3} />
      </svg>
      <Character
        c={c} kind="estudiant" framing="full" x={300} y={1560} scale={0.94}
        state="point" speaking lookAt={{x: 540, y: 620}}
        expr={E([P.p4, "surprised"], [K.formula2, "thinking"], [K.desastre, "shocked"])}
        reacts={[K.formula2, K.desastre]}
      />
      <Prop c={c} kind="examen" x={770} y={1220} scale={0.96} />
      <PillTag c={c} at={K.desastre - 0.1} until={P.p5} y={855} text="⚠️ DESASTRE AMB EL CABELL · T'HO EXPLIC AL FINAL" bg="rgba(7,9,14,0.94)" color={RED} border={C.amber} size={33} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 2 · CASC DE PLAYMOBIL VS. CADENA DE MOLLES I LLEI DE HOOKE ═════════════════

const P5: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutCount = 26.72; // Just després de "Playmobil" (26.72s), entra "perquè animar 100.000 pèls a mà és impossible"
  const helmetDrop = prog(t, P.p5 + 0.35, K.playmobil + 0.05, easeOutCubic);
  const hy = lerp(960, 1455, helmetDrop);
  return (
    <StoryScene c={c} from={P.p5} to={P.p6} backdrop="room-night" mood="night" zoom={[1.0, 1.05]} punch={[K.playmobil, K.centMil, K.impossible]} enter="cut" exit="cut">
      {/* Sub-tall 1 (23.55 - 26.72s): Zoom directe al cap d'en Tommy Vercetti (Vice City 2002) + casc de Playmobil rígid que s'encaixa exactament al seu cap */}
      <FocusClip
        c={c} file="clip_old_gta_vice_city_2002_water.mp4" from={P.p5} to={cutCount}
        clipDurS={9.0} startFromS={1.0} clipEndS={4.17} fx={0.50} fy={0.32} zoom={1.5} darken={0.14}
        fadeIn={0.04} fadeOut={0.05}
      />
      {t < cutCount ? (
        <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
          {/* Casc de Playmobil rígid d'una sola peça que baixa i s'encaixa sobre el cap d'en Tommy (x=496, y=1295) */}
          <g transform={`translate(496 ${hy})`}>
            <path
              d="M -78 28 C -82 -58 -44 -90 0 -90 C 44 -90 82 -58 78 28 L 62 38 L 54 -6 L -54 -6 L -62 38 Z"
              fill={C.amber} stroke="#2A1A12" strokeWidth={8} strokeLinejoin="round"
            />
            <path d="M -50 -58 C -22 -74 22 -74 50 -58" fill="none" stroke="#FFF3C4" strokeWidth={6} strokeLinecap="round" />
            <rect x={-215} y={-155} width={430} height={52} rx={14} fill="rgba(7,9,14,0.92)" stroke={C.amber} strokeWidth={3.5} />
            <text x={0} y={-121} textAnchor="middle" fontFamily={MONO} fontSize={24} fontWeight={900} fill={C.amber}>
              CASC PLAYMOBIL · 1 BLOC RÍGID
            </text>
          </g>
        </svg>
      ) : null}

      {/* Sub-tall 2 (26.72 - 30.13s): San Andreas 2004 + Odometer 100.000 PÈLS A MÀ = IMPOSSIBLE */}
      <FocusClip
        c={c} file="clip_old_gta_san_andreas_2004_water.mp4" from={cutCount} to={P.p6}
        clipDurS={8.0} startFromS={1.0} clipEndS={4.41} fx={0.48} fy={0.32} zoom={1.45} darken={0.22}
        fadeIn={0.04} fadeOut={0.08}
      />
      {t >= cutCount ? (
        <>
          <div style={{
            position: "absolute", left: 74, top: 1090, width: W - 148, padding: "26px 32px",
            borderRadius: 28, background: "rgba(7,9,14,0.92)", border: `4px solid ${RED}`,
            boxShadow: `0 22px 54px rgba(0,0,0,0.72), 0 0 34px ${RED}44`,
            display: "flex", flexDirection: "column", alignItems: "center", gap: 14,
          }}>
            <div style={{fontFamily: MONO, fontSize: 25, fontWeight: 800, color: C.gray, letterSpacing: 1.4}}>
              ANIMAR PÈL PER PÈL A MÀ (60 FPS):
            </div>
            <div style={{display: "flex", alignItems: "baseline", gap: 12}}>
              <Odometer c={c} start={cutCount} from={1200} value={100000} color={C.amber} size={64} />
              <span style={{fontFamily: MONO, fontSize: 44, fontWeight: 900, color: C.amber}}>pèls</span>
            </div>
            <div style={{
              padding: "10px 26px", borderRadius: 16, background: `${RED}24`, border: `3px solid ${RED}`,
              fontFamily: STORY_FONT, fontSize: 38, fontWeight: 900, color: RED,
            }}>
              ✕ ANIMAR-LOS A MÀ ÉS IMPOSSIBLE
            </div>
          </div>
          <Prop c={c} kind="consola" x={230} y={1540} scale={0.62} />
          <Prop c={c} kind="fire" x={230} y={1470} scale={0.78} />
        </>
      ) : null}
    </StoryScene>
  );
};

const P6: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const divP = prog(t, K.divideix - 0.1, K.molles2 + 0.2, easeOutCubic);
  const w = (t - P.p6) * 4.0;

  // 7 nodes del floc de cabell sobreposats directament sobre la cua alta (WAVY PONYTAIL) de la Lucia
  const overlayNodes = Array.from({length: 7}, (_, i) => {
    const u = i / 6;
    const bx = lerp(555, 685, u) + Math.sin(w - i * 0.55) * (8 + 26 * u);
    const by = lerp(440, 880, u);
    return {x: bx, y: by};
  });

  // Lupa tècnica lateral (x=76..1004, y=1030..1450) mostrant el floc dividit en N=7 segments units per molles
  const zoomNodes = Array.from({length: 7}, (_, i) => {
    const u = i / 6;
    const zx = lerp(155, 925, u);
    const zy = 1235 + Math.sin(w - i * 0.6) * (10 + 44 * u);
    return {x: zx, y: zy};
  });

  return (
    <StoryScene c={c} from={P.p6} to={P.p7} backdrop="room-night" mood="night" zoom={[1.0, 1.05]} punch={[K.divideix, K.molles2, K.hooke]} enter="cut" exit="cut">
      {/* Lucia amb la cua alta WAVY PONYTAIL girant el cap a esquerra i dreta */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={P.p6} to={P.p7}
        clipDurS={17.0} startFromS={12.3} clipEndS={16.9} fx={0.50} fy={0.34} zoom={1.15} darken={0.16}
      />

      {/* Cadena de segments i molles sobreposada damunt de la cua real + lupa d'enginyeria a sota */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        {/* 1) Sobreimpressió directa damunt de la cua de la Lucia */}
        {overlayNodes.slice(0, -1).map((n, i) => {
          const nxt = overlayNodes[i + 1];
          const vis = clamp((divP * 7 - i));
          if (vis <= 0.01) return null;
          return (
            <path
              key={`ov-s-${i}`}
              d={springPath(n.x, n.y, nxt.x, nxt.y, 4, 13)}
              fill="none" stroke={i % 2 === 0 ? C.cyan : C.violet} strokeWidth={6} opacity={vis}
            />
          );
        })}
        {overlayNodes.map((n, i) => {
          const vis = clamp((divP * 7 - i + 0.5));
          if (vis <= 0.01) return null;
          return (
            <circle key={`ov-n-${i}`} cx={n.x} cy={n.y} r={11} fill={i === 0 ? C.amber : C.cyan} stroke="#FFFFFF" strokeWidth={3.5} opacity={vis} />
          );
        })}

        {/* Línies de lupa des de la cua fins al panell d'enginyeria */}
        <line x1={610} y1={650} x2={140} y2={1045} stroke={`${C.cyan}88`} strokeWidth={3} strokeDasharray="10 8" />
        <line x1={670} y1={850} x2={940} y2={1045} stroke={`${C.cyan}88`} strokeWidth={3} strokeDasharray="10 8" />

        {/* 2) Panell Lupa: Floc dividit en petits segments units per molles */}
        <rect x={68} y={1045} width={W - 136} height={355} rx={28} fill="rgba(7,9,14,0.92)" stroke={C.cyan} strokeWidth={3.5} />
        <text x={110} y={1098} fontFamily={MONO} fontSize={24} fontWeight={900} fill={C.cyan}>
          🔍 1 FLOC DE CABELL = N SEGMENTS + MOLLES (LLEI DE HOOKE · 60 FPS)
        </text>
        {zoomNodes.slice(0, -1).map((n, i) => {
          const nxt = zoomNodes[i + 1];
          const vis = clamp((divP * 7 - i));
          if (vis <= 0.01) return null;
          return (
            <path
              key={`zm-s-${i}`}
              d={springPath(n.x, n.y, nxt.x, nxt.y, 5, 22)}
              fill="none" stroke={i % 2 === 0 ? C.violet : C.cyan} strokeWidth={7} opacity={vis}
            />
          );
        })}
        {zoomNodes.map((n, i) => {
          const vis = clamp((divP * 7 - i + 0.5));
          if (vis <= 0.01) return null;
          return (
            <g key={`zm-n-${i}`} opacity={vis}>
              <circle cx={n.x} cy={n.y} r={20} fill={i === 0 ? C.amber : "#0D1526"} stroke={i === 0 ? "#FFFFFF" : C.cyan} strokeWidth={5} />
              <text x={n.x} y={n.y + 7} textAnchor="middle" fontFamily={MONO} fontSize={18} fontWeight={900} fill="#FFFFFF">
                {i === 0 ? "0" : `m${i}`}
              </text>
            </g>
          );
        })}
      </svg>

      <CabraExplica
        c={c} from={P.p6 + 0.2} until={P.p7} side="right" y={1760} scale={0.86}
        pointAt={{x: 540, y: 1235}}
        gestures={[{at: P.p6, g: "point"}, {at: K.molles2, g: "explain"}, {at: K.hooke, g: "thumbsUp"}]}
        expr={E([P.p6, "happy"], [K.hooke, "proud"])}
      />
    </StoryScene>
  );
};

const P7: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const pForca = prog(t, K.forca - 0.1, K.forca + 0.25, easeOutCubic);
  const pRig = prog(t, K.rigidesa - 0.15, K.rigidesa + 0.25, easeOutCubic);
  const pEst = prog(t, K.estirament - 0.2, K.estirament + 0.25, easeOutCubic);

  // Estirament dinàmic Δx de la molla de demostració
  const stretch = lerp(20, 185, pEst) + (t >= K.estirament ? Math.sin((t - K.estirament) * 6) * 28 : 0);
  const eqY = 1090;
  const curY = eqY + stretch;

  return (
    <MathScene c={c} from={P.p7} to={P.p8} enter="cut" exit="cut">
      <FocusClip
        c={c} file="clip_hair_rooftop_clean.mp4" from={P.p7} to={P.p8}
        clipDurS={2.35} startFromS={0.0} clipEndS={2.3} fx={0.5} fy={0.35} zoom={1.14} opacity={0.22} darken={0.5}
      />

      {/* Equació de la Llei de Hooke en KaTeX gegant */}
      <MathCard
        c={c} at={P.p7 + 0.12} until={P.p8} y={515}
        latex="F_e = -k \cdot \Delta x"
        label="LLEI DE HOOKE (FORÇA ELÀSTICA RESTAURADORA)"
        color={C.cyan} size={74}
      />

      {/* 3 targetes sincronitzades amb cada paraula pronunciada */}
      <div style={{
        position: "absolute", left: 68, top: 680, width: W - 136,
        display: "flex", justifyContent: "space-between", gap: 18,
      }}>
        <div style={{
          flex: 1, padding: "18px 16px", borderRadius: 22, opacity: 0.25 + 0.75 * pForca,
          transform: `scale(${0.92 + 0.08 * pForca})`,
          background: "rgba(0,245,212,0.13)", border: `3px solid ${C.cyan}`, textAlign: "center",
        }}>
          <Tex tex="F_e" size={44} color={C.cyan} />
          <div style={{fontFamily: STORY_FONT, fontSize: 23, fontWeight: 800, color: "#FFFFFF", marginTop: 6}}>
            Força elàstica
          </div>
        </div>
        <div style={{
          flex: 1, padding: "18px 16px", borderRadius: 22, opacity: 0.25 + 0.75 * pRig,
          transform: `scale(${0.92 + 0.08 * pRig})`,
          background: "rgba(245,158,11,0.14)", border: `3px solid ${C.amber}`, textAlign: "center",
        }}>
          <Tex tex="-k" size={44} color={C.amber} />
          <div style={{fontFamily: STORY_FONT, fontSize: 23, fontWeight: 800, color: "#FFFFFF", marginTop: 6}}>
            Constant rigidesa
          </div>
        </div>
        <div style={{
          flex: 1, padding: "18px 16px", borderRadius: 22, opacity: 0.25 + 0.75 * pEst,
          transform: `scale(${0.92 + 0.08 * pEst})`,
          background: "rgba(139,92,246,0.16)", border: `3px solid ${C.violet}`, textAlign: "center",
        }}>
          <Tex tex="\Delta x" size={44} color={C.violet} />
          <div style={{fontFamily: STORY_FONT, fontSize: 23, fontWeight: 800, color: "#FFFFFF", marginTop: 6}}>
            Estirament
          </div>
        </div>
      </div>

      {/* Simulació física interactiva: molla estirada Δx cap avall i vector força F_e cap amunt */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <rect x={76} y={880} width={W - 152} height={540} rx={28} fill="rgba(7,9,14,0.86)" stroke={`${C.cyan}66`} strokeWidth={3} />
        {/* Suport superior (arrel del cabell) */}
        <line x1={320} y1={940} x2={560} y2={940} stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" />
        <text x={440} y={922} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={800} fill={C.gray}>
          ARREL DEL CABELL (x₀)
        </text>
        {/* Posició d'equilibri x_0 */}
        <line x1={260} y1={eqY} x2={780} y2={eqY} stroke={`${C.gray}88`} strokeWidth={3} strokeDasharray="10 10" />
        <text x={800} y={eqY + 8} fontFamily={MONO} fontSize={22} fontWeight={700} fill={C.gray}>
          equilibri
        </text>

        {/* Molla estirada des de (440, 940) fins a (440, curY) */}
        <path d={springPath(440, 940, 440, curY - 26, 7, 34)} fill="none" stroke={C.violet} strokeWidth={8} strokeLinecap="round" />
        <circle cx={440} cy={curY} r={30} fill={C.violet} stroke="#FFFFFF" strokeWidth={5} />
        <text x={440} y={curY + 8} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={900} fill="#FFFFFF">
          m
        </text>

        {/* Cota d'estirament Δx (cap avall, violeta) */}
        <line x1={610} y1={eqY} x2={610} y2={curY} stroke={C.violet} strokeWidth={7} />
        <polygon points={`610,${curY + 12} 596,${curY - 12} 624,${curY - 12}`} fill={C.violet} />
        <text x={640} y={(eqY + curY) / 2 + 10} fontFamily={MONO} fontSize={30} fontWeight={900} fill={C.violet}>
          Δx (estirament)
        </text>

        {/* Vector Força restauradora F_e = -k·Δx (cap amunt, cian) */}
        <line x1={310} y1={curY} x2={310} y2={curY - stretch * 0.95} stroke={C.cyan} strokeWidth={10} strokeLinecap="round" />
        <polygon points={`310,${curY - stretch * 0.95 - 18} 292,${curY - stretch * 0.95 + 14} 328,${curY - stretch * 0.95 + 14}`} fill={C.cyan} />
        <text x={285} y={curY - stretch * 0.45} textAnchor="end" fontFamily={MONO} fontSize={30} fontWeight={900} fill={C.cyan}>
          Fₑ = −k·Δx
        </text>
      </svg>

      <CabraExplica
        c={c} from={P.p7 + 0.15} until={P.p8} side="right" y={1760} scale={0.88}
        pointAt={{x: 540, y: 1120}}
        gestures={[{at: P.p7, g: "chalk"}, {at: K.rigidesa, g: "explain"}, {at: K.estirament, g: "point"}]}
        expr={E([P.p7, "happy"], [K.estirament, "determined"])}
      />
    </MathScene>
  );
};

const P8: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutConv = 45.20; // Just després de "Quan el personatge gira el cap" (45.10s), entra "o va en un descapotable..."

  // Cadena de 6 nusos sobreposada a la cua rossa del descapotable + esquema de propagació d'ona
  const waveT = Math.max(0, t - cutConv);
  const pulseU = clamp((t - K.nus + 0.15) / (K.viatja - K.nus + 1.4));

  const nodes = Array.from({length: 6}, (_, i) => {
    const u = i / 5;
    const phase = waveT * 5.2 - i * 0.75;
    // Coordenades exactes sobre la cua rossa de la noia del descapotable (amb fx=0.28 queda centrada a x=480..210, y=855..940)
    const x = lerp(480, 210, u) + Math.sin(phase) * (6 + 18 * u);
    const y = lerp(855, 935, u) + Math.cos(phase * 1.1) * (8 + 26 * u);
    return {x, y};
  });

  const chainPath = `M ${nodes.map((n) => `${n.x.toFixed(1)} ${n.y.toFixed(1)}`).join(" L ")}`;
  const chainLen = getLength(chainPath);
  const pulsePt = getPointAtLength(chainPath, pulseU * chainLen) ?? nodes[0];

  return (
    <StoryScene c={c} from={P.p8} to={P.p9} backdrop="city-night" mood="night" zoom={[1.0, 1.05]} punch={[K.descapotable, K.nus, K.viatja]} enter="cut" exit="cut">
      {/* Sub-tall 1 (43.87 - 45.20s): Lucia girant el cap de perfil a frontal ("Quan el personatge gira el cap") */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={P.p8} to={cutConv}
        clipDurS={17.0} startFromS={14.2} clipEndS={15.6} fx={0.50} fy={0.34} zoom={1.16} darken={0.12}
        fadeIn={0.03} fadeOut={0.04}
      />
      <PillTag c={c} at={P.p8 + 0.05} until={cutConv} y={1390} text="1️⃣ QUAN GIRA EL CAP..." bg="rgba(7,9,14,0.9)" color={C.cyan} border={C.cyan} size={38} />

      {/* Sub-tall 2 (45.20 - 52.44s): Noia al descapotable al vent (centrada amb fx=0.28) + cadena de 6 nusos i molles sobre la seva cua */}
      <FocusClip
        c={c} file="clip_hair_convertible_wind.mp4" from={cutConv} to={P.p9}
        clipDurS={2.2} startFromS={0.0} clipEndS={2.18} fx={0.28} fy={0.36} zoom={1.18} darken={0.14}
        fadeIn={0.03} fadeOut={0.08}
      />
      {t >= cutConv ? (
        <>
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            {/* Molles acoblades damunt de la cua rossa al vent */}
            {nodes.slice(0, -1).map((n, i) => {
              const nxt = nodes[i + 1];
              const active = pulseU * 5 >= i;
              return (
                <path
                  key={`conv-s-${i}`}
                  d={springPath(n.x, n.y, nxt.x, nxt.y, 4, 15)}
                  fill="none"
                  stroke={active ? C.amber : C.cyan}
                  strokeWidth={active ? 7 : 5}
                />
              );
            })}
            {nodes.map((n, i) => {
              const active = Math.abs(pulseU * 5 - i) < 1.1;
              return (
                <g key={`conv-n-${i}`}>
                  <circle
                    cx={n.x} cy={n.y} r={active ? 18 : 13}
                    fill={i === 0 ? C.amber : active ? C.amber : C.cyan}
                    stroke="#FFFFFF" strokeWidth={3.5}
                  />
                  <text x={n.x} y={n.y - 24} textAnchor="middle" fontFamily={MONO} fontSize={20} fontWeight={900} fill="#FFFFFF">
                    {`Nus ${i + 1}`}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Pols lluminós amb estela (<Streak>) que viatja del Nus 1 al Nus 6 */}
          <Streak c={c} lag={1.3} layers={6} op={0.5}>
            {() => (
              <div style={{position: "absolute", left: pulsePt.x - 20, top: pulsePt.y - 20}}>
                <Circle radius={20} fill={C.amber} />
              </div>
            )}
          </Streak>

          {/* Esquema inferior de transmissió Nus 1 -> Nus 2 -> ... -> Nus 6 */}
          <div style={{
            position: "absolute", left: 68, top: 1185, width: W - 136, padding: "22px 26px",
            borderRadius: 26, background: "rgba(7,9,14,0.92)", border: `3.5px solid ${C.cyan}`,
            boxShadow: "0 18px 46px rgba(0,0,0,0.68)",
          }}>
            <div style={{fontFamily: MONO, fontSize: 23, fontWeight: 900, color: C.amber, marginBottom: 10}}>
              ⚡ PROPAGACIÓ DE LA TENSIÓ DE DALT A BAIX:
            </div>
            <div style={{fontFamily: STORY_FONT, fontSize: 28, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.35}}>
              Nus 1 (arrel) s&apos;estira → estira Molla 2 → l&apos;ona viatja fins a la punta
            </div>
          </div>
        </>
      ) : null}
    </StoryScene>
  );
};

// ═════════════════ BLOC 3 · EL DESASTRE DEL M.H.S. INFINIT I L'AMORTIMENT ═════════════════

const P9: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const drawP = prog(t, P.p9 + 0.35, P.p10 - 0.25, easeOutCubic);

  // Ona sinusoïdal pura d'amplitud constant (MHS perfecte sense esmorteïment)
  const pts: string[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = lerp(130, 950, u);
    const y = 1180 - Math.cos(u * Math.PI * 6) * 145;
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const sinePath = pts.join(" ");
  const ev = evolvePath(drawP, sinePath);

  return (
    <MathScene c={c} from={P.p9} to={P.p10} enter="cut" exit="cut">
      <HudVideo
        c={c} file="clip_hair_mud_girl.mp4" from={P.p9} to={P.p10}
        clipDurS={2.18} startFromS={0.7} clipEndS={2.15} y={370} h={310}
        label="SI NOMÉS POSES F = −k · Δx" accent={RED}
      />
      <MathCard
        c={c} at={P.p9 + 0.15} until={P.p10} y={775}
        latex="F = -k \cdot \Delta x \implies x(t) = A\cos(\omega t)"
        label="MOVIMENT HARMÒNIC SIMPLE (M.H.S.) PERFECTE"
        color={RED} size={46}
      />

      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <rect x={76} y={945} width={W - 152} height={470} rx={26} fill="rgba(7,9,14,0.88)" stroke={`${RED}88`} strokeWidth={3} />
        {/* Envolupant d'amplitud constant +A i -A */}
        <line x1={130} y1={1035} x2={950} y2={1035} stroke={C.amber} strokeWidth={3} strokeDasharray="12 8" />
        <line x1={130} y1={1325} x2={950} y2={1325} stroke={C.amber} strokeWidth={3} strokeDasharray="12 8" />
        <line x1={130} y1={1180} x2={950} y2={1180} stroke={`${C.gray}66`} strokeWidth={2} />
        <text x={955} y={1025} textAnchor="end" fontFamily={MONO} fontSize={22} fontWeight={900} fill={C.amber}>
          +A (amplitud constant: no frena mai!)
        </text>
        <path d={sinePath} fill="none" stroke={RED} strokeWidth={8} strokeLinecap="round" {...ev} />
      </svg>

      <CabraExplica
        c={c} from={P.p9 + 0.12} until={P.p10} side="right" y={1760} scale={0.86}
        pointAt={{x: 540, y: 1180}}
        gestures={[{at: P.p9, g: "point"}, {at: K.harmonic, g: "explain"}]}
        expr={E([P.p9, "shocked"], [K.harmonic, "surprised"])}
      />
    </MathScene>
  );
};

const P10: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  // Oscil·lació perpètua d'alta freqüència (energia mecànica 100% conservada)
  const osc = Math.sin((t - P.p10) * 14);

  return (
    <MathScene c={c} from={P.p10} to={P.p11} enter="cut" exit="cut">
      {/* Esquerra: clip real en bucle ràpid d'1,1s on les cues de cabell reboten amunt i avall sense parar */}
      <HudVideo
        c={c} file="clip_hair_mud_girl.mp4" from={P.p10} to={P.p11}
        clipDurS={2.18} startFromS={0.95} clipEndS={2.05}
        x={64} y={400} w={460} h={660}
        label="REBOT INFINIT" accent={RED}
      />

      {/* Dreta: simulació de la cadena de molles botant amunt i avall + barra d'energia E = 100% */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <rect x={556} y={400} width={460} height={660} rx={26} fill="rgba(7,9,14,0.9)" stroke={RED} strokeWidth={3.5} />
        <text x={786} y={448} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={900} fill={RED}>
          SIMULACIÓ SENSE FREGAMENT
        </text>
        {/* Suport d'arrel */}
        <line x1={686} y1={495} x2={886} y2={495} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
        {/* Molla botant amunt i avall sense aturar-se */}
        <path d={springPath(786, 495, 786, 740 + osc * 145, 7, 36)} fill="none" stroke={RED} strokeWidth={8} />
        <circle cx={786} cy={765 + osc * 145} r={30} fill={RED} stroke="#FFFFFF" strokeWidth={4} />

        {/* Barra d'energia mecànica 100% constant */}
        <rect x={600} y={960} width={372} height={36} rx={12} fill="#182032" stroke={C.amber} strokeWidth={3} />
        <rect x={604} y={964} width={364} height={28} rx={9} fill={C.amber} />
        <text x={786} y={986} textAnchor="middle" fontFamily={MONO} fontSize={20} fontWeight={900} fill="#07090E">
          ENERGIA E = ½ k A² = 100%
        </text>
      </svg>

      <MathCard
        c={c} at={P.p10 + 0.15} until={P.p11} y={1185}
        latex="E_m = \frac{1}{2}kA^2 = \text{constant} \implies t \to \infty"
        label="DESPRÉS D'UN SOL SALT: BOTANT FINS A L'INFINIT!"
        color={C.amber} size={42}
      />

      <CabraExplica
        c={c} from={P.p10 + 0.12} until={P.p11} side="right" y={1760} scale={0.86}
        pointAt={{x: 786, y: 740}}
        gestures={[{at: P.p10, g: "facepalm"}, {at: K.botant, g: "shrug"}]}
        expr={E([P.p10, "shocked"], [K.infinit, "laugh"])}
      />
    </MathScene>
  );
};

const P11: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const dampAppear = prog(t, K.amortiment - 0.15, K.velocitat + 0.2, easeOutCubic);

  return (
    <MathScene c={c} from={P.p11} to={P.p12} enter="cut" exit="cut">
      <FocusClip
        c={c} file="clip_hair_convertible_wind.mp4" from={P.p11} to={P.p12}
        clipDurS={2.2} startFromS={0.0} clipEndS={2.18} fx={0.42} fy={0.36} zoom={1.16} opacity={0.24} darken={0.5}
      />

      <MathCard
        c={c} at={P.p11 + 0.12} until={P.p12} y={530}
        latex="F_{\text{amort}} = -b \cdot v"
        label="FORÇA D'AMORTIMENT PROPORCIONAL A LA VELOCITAT"
        color={C.amber} size={68}
      />

      {/* Diagrama físic: cada nus del cabell que es mou amb velocitat v rep una força oposada -b·v de l'aire */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <rect x={76} y={740} width={W - 152} height={630} rx={28} fill="rgba(7,9,14,0.88)" stroke={`${C.amber}88`} strokeWidth={3.5} />
        <text x={540} y={796} textAnchor="middle" fontFamily={MONO} fontSize={25} fontWeight={900} fill={C.amber}>
          🌬️ FREGAMENT AMB L&apos;AIRE SOBRE CADA NUS DEL CABELL
        </text>

        {/* Nus de cabell al centre (540, 1070) */}
        <path d={springPath(540, 835, 540, 1020, 5, 28)} fill="none" stroke={C.violet} strokeWidth={7} />
        <circle cx={540} cy={1070} r={44} fill="#121C32" stroke={C.cyan} strokeWidth={6} />
        <text x={540} y={1080} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={900} fill="#FFFFFF">
          nus
        </text>

        {/* Vector velocitat v (cap avall, cian) */}
        <line x1={540} y1={1125} x2={540} y2={1295} stroke={C.cyan} strokeWidth={11} strokeLinecap="round" />
        <polygon points="540,1318 520,1285 560,1285" fill={C.cyan} />
        <text x={575} y={1245} fontFamily={MONO} fontSize={32} fontWeight={900} fill={C.cyan}>
          v (velocitat)
        </text>

        {/* Vector força d'amortiment F_amort = -b·v (cap amunt, oposat a v, àmbar) */}
        <g opacity={dampAppear}>
          <line x1={380} y1={1070} x2={380} y2={885} stroke={C.amber} strokeWidth={11} strokeLinecap="round" />
          <polygon points="380,860 360,895 400,895" fill={C.amber} />
          <text x={355} y={975} textAnchor="end" fontFamily={MONO} fontSize={30} fontWeight={900} fill={C.amber}>
            F = −b · v
          </text>
          <text x={355} y={1012} textAnchor="end" fontFamily={STORY_FONT} fontSize={24} fontWeight={800} fill="#FFFFFF">
            (frena el rebot)
          </text>
        </g>
      </svg>

      <CabraExplica
        c={c} from={P.p11 + 0.12} until={P.p12} side="right" y={1760} scale={0.86}
        pointAt={{x: 540, y: 1070}}
        gestures={[{at: P.p11, g: "chalk"}, {at: K.amortiment, g: "explain"}, {at: K.velocitat, g: "thumbsUp"}]}
        expr={E([P.p11, "determined"], [K.amortiment, "proud"])}
      />
    </MathScene>
  );
};

const P12: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const curveP = prog(t, P.p12 + 0.15, 71.2, easeOutCubic);
  const settlePhase = t >= 70.65; // "fins que el cabell s'atura suaument sobre les espatlles"

  // Corba d'oscil·lador harmònic esmorteït: x(t) = A · e^(-γt) · cos(ωt)
  const pts: string[] = [];
  const envTop: string[] = [];
  const envBot: string[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = lerp(115, 965, u);
    const env = Math.exp(-3.4 * u) * 125;
    const y = 860 - env * Math.cos(u * Math.PI * 7);
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
    envTop.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${(860 - env).toFixed(1)}`);
    envBot.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${(860 + env).toFixed(1)}`);
  }
  const dampedPath = pts.join(" ");
  const ev = evolvePath(curveP, dampedPath);

  return (
    <MathScene c={c} from={P.p12} to={P.p13} enter="cut" exit="cut">
      {/* Fons o finestra gran amb clip_hair_rooftop_clean.mp4 (0.85..2.35s) on el cabell s'atura suaument sobre les espatlles */}
      <FocusClip
        c={c} file="clip_hair_rooftop_clean.mp4" from={P.p12} to={P.p13}
        clipDurS={2.35} startFromS={0.85} clipEndS={2.35} fx={0.50} fy={0.36} zoom={1.14}
        opacity={settlePhase ? 0.96 : 0.3} darken={settlePhase ? 0.12 : 0.45}
      />

      {/* Equació completa sempre visible a la part superior */}
      <MathCard
        c={c} at={P.p12 + 0.08} until={P.p13} y={485}
        latex="F_{\text{total}} = -k \cdot \Delta x - b \cdot v"
        label="LLEI DE HOOKE + AMORTIMENT (ENERGIA DISSIPADA)"
        color={GREEN} size={52}
      />

      {/* Gràfica d'esmorteïment exponencial (a dalt al mig; quan entra el pla de les espatlles baixa a sota per deixar la cara i espatlles netes) */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <g transform={settlePhase ? "translate(0 720) scale(1 0.82)" : undefined}>
          <rect x={76} y={690} width={W - 152} height={340} rx={26} fill="rgba(7,9,14,0.88)" stroke={GREEN} strokeWidth={3.5} />
          <line x1={115} y1={860} x2={965} y2={860} stroke={`${C.gray}66`} strokeWidth={2} />
          <path d={envTop.join(" ")} fill="none" stroke={C.amber} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />
          <path d={envBot.join(" ")} fill="none" stroke={C.amber} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />
          <path d={dampedPath} fill="none" stroke={GREEN} strokeWidth={7} strokeLinecap="round" {...ev} />
          <text x={945} y={735} textAnchor="end" fontFamily={MONO} fontSize={21} fontWeight={900} fill={GREEN}>
            x(t) = A·e^(−γt)·cos(ωt) → 0
          </text>
        </g>

        {/* Quan la veu diu "fins que el cabell s'atura suaument sobre les espatlles", ressaltem exactament l'alçada de les espatlles (y=1020..1240) */}
        {settlePhase ? (
          <g>
            <rect x={280} y={1020} width={560} height={220} rx={26} fill="none" stroke={GREEN} strokeWidth={5} strokeDasharray="16 10" />
            <circle cx={380} cy={1140} r={13} fill={GREEN} stroke="#FFFFFF" strokeWidth={3.5} />
            <circle cx={755} cy={1125} r={13} fill={GREEN} stroke="#FFFFFF" strokeWidth={3.5} />
          </g>
        ) : null}
      </svg>

      <PillTag
        c={c} at={70.7} until={P.p13} y={1285}
        text="✓ S'ATURA SUAUMENT SOBRE LES ESPATLLES (v → 0)"
        bg="rgba(7,9,14,0.92)" color={GREEN} border={GREEN} size={34}
      />
    </MathScene>
  );
};

// ═════════════════ BLOC 4 · CLIFFHANGER PART 4 (POLICIA) + CTA + BUCLE ═════════════════

const P13: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutHidden = 80.93; // Just després de "per saber si t'ha vist" (80.93s), entra "o si estàs amagat darrere seu"

  return (
    <StoryScene c={c} from={P.p13} to={P.p14} backdrop="street" zoom={[1.0, 1.05]} punch={[K.selectivitat, K.policia, K.amagat]} enter="cut" exit="cut">
      {/* Sub-tall 1 (73.37 - 80.93s): Policia detectant el jugador a peu ("per saber si t'ha vist") */}
      <FocusClip
        c={c} file="gameplay_police_on_foot_sight.mp4" from={P.p13} to={cutHidden}
        clipDurS={11.0} startFromS={0.0} clipEndS={7.56} fx={0.48} fy={0.46} zoom={1.08} darken={0.16}
        fadeIn={0.04} fadeOut={0.04}
      />
      {t < cutHidden ? (
        <>
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            {/* Con de visió del policia apuntant cap al protagonista */}
            <polygon points="595,625 260,990 740,990" fill={`${RED}2E`} stroke={RED} strokeWidth={4} strokeDasharray="14 8" />
            {/* Vector mirada policia v i vector posició jugador u */}
            <line x1={595} y1={625} x2={475} y2={885} stroke={C.cyan} strokeWidth={8} strokeLinecap="round" />
            <circle cx={595} cy={625} r={14} fill={RED} stroke="#FFFFFF" strokeWidth={4} />
            <circle cx={475} cy={885} r={14} fill={C.cyan} stroke="#FFFFFF" strokeWidth={4} />
            <text x={625} y={625} fontFamily={MONO} fontSize={24} fontWeight={900} fill={RED}>
              POLICIA (v⃗)
            </text>
            <text x={450} y={930} textAnchor="end" fontFamily={MONO} fontSize={24} fontWeight={900} fill={C.cyan}>
              TU (u⃗) · T&apos;HA VIST! (u⃗·v⃗ &gt; 0)
            </text>
          </svg>
          <MathCard
            c={c} at={K.selectivitat - 0.3} until={cutHidden} y={1320}
            latex="\vec{u}\cdot\vec{v} = |\vec{u}|\,|\vec{v}|\cos\alpha"
            label="MATEMÀTIQUES DE SELECTIVITAT · PART 4"
            color={C.cyan} size={46}
          />
        </>
      ) : null}

      {/* Sub-tall 2 (80.93 - 82.38s): Obstacle / darrere del cotxe policial ("o si estàs amagat darrere seu") */}
      <FocusClip
        c={c} file="gameplay_police_behind_wall.mp4" from={cutHidden} to={P.p14}
        clipDurS={10.0} startFromS={5.5} clipEndS={7.5} fx={0.46} fy={0.48} zoom={1.08} darken={0.16}
        fadeIn={0.03} fadeOut={0.08}
      />
      {t >= cutHidden ? (
        <>
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            {/* Mur/obstacle tallant la línia de visió + con verd darrere seu */}
            <line x1={320} y1={720} x2={760} y2={720} stroke={C.amber} strokeWidth={12} strokeLinecap="round" />
            <line x1={540} y1={560} x2={540} y2={880} stroke={GREEN} strokeWidth={7} strokeDasharray="14 10" />
            <circle cx={540} cy={880} r={16} fill={GREEN} stroke="#FFFFFF" strokeWidth={4} />
          </svg>
          <PillTag
            c={c} at={cutHidden + 0.02} until={P.p14} y={1340}
            text="✓ AMAGAT DARRERE SEU (u⃗ · v⃗ < 0 / MUR)"
            bg="rgba(7,9,14,0.92)" color={GREEN} border={GREEN} size={38}
          />
        </>
      ) : null}
    </StoryScene>
  );
};

const P14: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p14} to={P.p15} backdrop="city-night" mood="warm" zoom={[1.02, 1.1]} punch={[K.part4, K.segueix]} enter="cut" exit="cut">
      <FocusClip
        c={c} file="gameplay_police_car_chase.mp4" from={P.p14} to={P.p15}
        clipDurS={10.0} startFromS={0.0} clipEndS={3.2} fx={0.5} fy={0.5} zoom={1.08} opacity={0.42} darken={0.35}
      />
      <PillTag c={c} at={P.p14 + 0.05} until={P.p15} y={520} text="PRÒXIMAMENT · PART 4: LA POLICIA" bg={C.violet} color="#FFFFFF" border={C.cyan} size={42} rot={-2} />
      <Character
        c={c} kind="estudiant" framing="bust" x={250} y={1180} scale={1.06}
        state="point" speaking lookAt={{x: 620, y: 1420}}
        expr={E([P.p14, "happy"], [K.segueix, "wink"])}
        reacts={[K.part4, K.segueix]}
      />
      <Prop c={c} kind="consola" x={830} y={1320} scale={0.68} value={0.2} />
      <CabraExplica
        c={c} from={P.p14 + 0.08} until={P.p15} side="right" y={1740} scale={0.95}
        pointAt={{x: 540, y: 1420}}
        gestures={[{at: P.p14, g: "celebrate"}, {at: K.part4, g: "thumbsUp"}, {at: K.segueix, g: "point"}]}
        expr={E([P.p14, "happy"], [K.segueix, "wink"])}
      />
      <FollowCTA c={c} likeTime={K.part4} followTime={K.segueix} label="SEGUEIX-ME" y={1420} />
    </StoryScene>
  );
};

const P15: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p15} to={P.end} backdrop="city-day" zoom={[1.04, 1.14]} punch={[K.saps]} enter="cut" exit="cut">
      <FocusClip
        c={c} file="clip_hair_rooftop_clean.mp4" from={P.p15} to={P.end}
        clipDurS={2.35} startFromS={0.0} clipEndS={1.6} fx={0.50} fy={0.34} zoom={1.12} darken={0.12}
      />
    </StoryScene>
  );
};

export const ReelGTA6CabellPart3: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles = true, sfxGain = 1.65}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  const {t} = c;
  const q = K.saps + 0.22;
  const through = prog(t, q, q + 0.52, easeInCubic);
  const lp = prog(t, q + 0.22, q + 0.72, easeOutCubic);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={false} sfxGain={sfxGain} duck>
      <P1 c={c} /><P2 c={c} /><P3 c={c} /><P4 c={c} /><P5 c={c} /><P6 c={c} /><P7 c={c} />
      <P8 c={c} /><P9 c={c} /><P10 c={c} /><P11 c={c} /><P12 c={c} /><P13 c={c} /><P14 c={c} />
      <AbsoluteFill style={{transform: `scale(${1 + 3.8 * through})`, transformOrigin: "540px 960px", opacity: 1 - prog(t, q + 0.18, q + 0.45)}}>
        <P15 c={c} />
      </AbsoluteFill>
      {/* Bucle perfecte: zoom-through + flash cap al fotograma 0 (P1 congelat a t=0) */}
      <Flash c={c} at={q + 0.18} dur={0.32} />
      {t >= q + 0.22 ? (
        <AbsoluteFill style={{opacity: prog(t, q + 0.22, q + 0.48), transform: lp < 1 ? `scale(${lerp(0.65, 1, lp)})` : undefined}}>
          <P1 c={{...c, t: 0, frame: 0}} />
        </AbsoluteFill>
      ) : null}
      {showSubtitles && c.frame > 0 ? <Captions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
