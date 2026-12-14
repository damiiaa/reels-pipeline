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
import {AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import {Circle} from "@remotion/shapes";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, easeOutCubic, easeInCubic,
  Character, CabraExplica, FollowCTA, Prop, StoryScene, MathScene, Flash,
  ReelStageV2, Tex, FormulaBox, STORY_FONT,
  type Ctx, type Cue, type Sfx, type ExprKey, type Expression,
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

/** Genera el tram de molla i(->i+1) seguint una polilínia de punts al llarg d'un floc corbat. */
const curvedSpringSegment = (
  a: {x: number; y: number},
  b: {x: number; y: number},
  coils = 4,
  amp = 13,
): string => springPath(a.x, a.y, b.x, b.y, coils, amp);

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

const CleanCaptions: React.FC<{c: Cx; cues: Cue[]; accent?: string; size?: number}> = ({
  c, cues, accent = C.amber, size = 72,
}) => {
  const {t} = c;
  const activeCue = cues.find((cue) => t >= cue.start && t <= cue.end);
  if (!activeCue) return null;
  const o = win(t, activeCue.start, activeCue.end, 0.04, 0.06);
  if (o <= 0.01) return null;
  const s = 0.94 + 0.06 * clamp(sp(c, activeCue.start));
  return (
    <>
      <div style={{
        position: "absolute", left: 0, top: 0, width: W, height: 540, pointerEvents: "none",
        background: "linear-gradient(180deg, rgba(7,9,14,0.88) 0%, rgba(7,9,14,0.62) 56%, rgba(7,9,14,0) 100%)",
      }} />
      <div style={{
        position: "absolute", left: 52, top: 250, width: W - 104, height: 190,
        display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center",
        alignContent: "center", gap: "6px 28px", opacity: o,
        transform: `scale(${s})`, pointerEvents: "none",
      }}>
        {activeCue.words.map((w, i) => {
          const isCurrent = t >= w.start && t <= w.end + 0.06;
          const isPast = t > w.end + 0.06;
          const k = isCurrent ? clamp(sp(c, w.start)) : 0;
          const color = isCurrent ? accent : w.key ? C.cyan : "#FFFFFF";
          return (
            <span key={`${w.start}-${i}`} style={{
              display: "inline-block", padding: "0 4px",
              fontFamily: STORY_FONT, fontWeight: 900, fontSize: size, lineHeight: 1.12,
              color, opacity: isCurrent || isPast ? 1 : 0.72,
              transform: isCurrent ? `scale(${1 + 0.06 * k})` : undefined,
              textShadow: "0 4px 12px rgba(0,0,0,0.98), 0 0 28px rgba(0,0,0,0.95)",
            }}>
              {w.text}
            </span>
          );
        })}
      </div>
    </>
  );
};

// ═════════════════ BLOC 1 · HOOK DEL CABELL + MISTERI DE LES MOLLES ═════════════════

const P1: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutHair = 4.20; // Just després de "no és cap tiroteig:" (4.16s), entra "és com es mou aquest cabell"
  const stampP = prog(t, K.tiroteig - 0.08, K.tiroteig + 0.22, easeOutCubic);
  const hairArc = "M 445 500 C 350 610 295 730 275 860";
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
            <defs>
              <filter id="p1HairGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path d={hairArc} fill="none" stroke={C.cyan} strokeWidth={8} strokeLinecap="round" opacity={0.82} filter="url(#p1HairGlow)" {...arcEv} />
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
      {/* Lucia girant el cap a contrallum sense la tanca inicial ni fils sobreposats */}
      <FocusClip
        c={c} file="clip_hair_prison_lucia.mp4" from={P.p2} to={P.p3}
        clipDurS={3.45} startFromS={1.2} clipEndS={3.4} fx={0.35} fy={0.38} zoom={1.12} darken={0.14}
      />
      {t >= K.formula - 0.15 ? (
        <div style={{position: "absolute", left: 0, top: lerp(320, 0, examP), width: W, height: H, opacity: examP}}>
          <Prop c={c} kind="examen" x={710} y={1310} scale={0.92} />
        </div>
      ) : null}
      <PillTag c={c} at={K.secret} until={P.p3} y={1625} text="FÍSICA DE BATXILLERAT" bg="rgba(7,9,14,0.92)" color={C.amber} border={C.violet} size={36} />
    </StoryScene>
  );
};

const P3: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutSprings = 12.72; // Just després de "cap animació gravada:" (12.65s), entra "per la teva consola, aquesta cabellera són milers de molles invisibles"
  const scanP = prog(t, cutSprings, cutSprings + 1.4, easeOutCubic);
  const sway = Math.sin((t - cutSprings) * 3.8) * 14;

  // 5 cadenes de molles corbades alineades estrictament sobre els flocs solts reals (cara 100% neta)
  const strands: Array<{pts: Array<{x: number; y: number}>; col: string}> = [
    {pts: [{x: 310, y: 475}, {x: 190, y: 620}, {x: 115, y: 840}, {x: 90, y: 1080}], col: C.cyan},
    {pts: [{x: 390, y: 440}, {x: 265, y: 585}, {x: 205, y: 810}, {x: 185, y: 1050}], col: C.violet},
    {pts: [{x: 430, y: 435}, {x: 315, y: 560}, {x: 260, y: 770}, {x: 245, y: 1010}], col: C.amber},
    {pts: [{x: 750, y: 445}, {x: 865, y: 570}, {x: 915, y: 780}, {x: 935, y: 1030}], col: C.violet},
    {pts: [{x: 800, y: 475}, {x: 915, y: 620}, {x: 975, y: 840}, {x: 995, y: 1090}], col: C.cyan},
  ];

  return (
    <StoryScene c={c} from={P.p3} to={P.p4} backdrop="room-night" mood="night" zoom={[1.0, 1.04]} punch={[K.gravada, K.consola, K.molles]} enter="cut" exit="cut">
      {/* Sub-tall 1 (10.04 - 12.72s): Lucia girant el cap amb WAVY TOPKNOT ("aquí no hi ha cap animació gravada") */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={P.p3} to={cutSprings}
        clipDurS={17.0} startFromS={8.8} clipEndS={11.6} fx={0.56} fy={0.34} zoom={1.34} darken={0.14}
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

      {/* Sub-tall 2 (12.72 - 17.08s): Lucia amb cabellera llarga solta + molles neó il·luminades damunt dels flocs reals */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={cutSprings} to={P.p4}
        clipDurS={17.0} startFromS={1.55} clipEndS={3.85} fx={0.55} fy={0.38} zoom={1.18} darken={0.18}
        fadeIn={0.04} fadeOut={0.08}
      />
      {t >= cutSprings ? (
        <>
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            <defs>
              <filter id="neonSpringGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {/* Línia làser d'escàner vertical */}
            {scanP < 0.99 ? (
              <line x1={lerp(120, 960, scanP)} y1={340} x2={lerp(120, 960, scanP)} y2={1140} stroke={C.cyan} strokeWidth={6} opacity={0.9} />
            ) : null}
            <g filter="url(#neonSpringGlow)">
              {strands.map((s, idx) => {
                const appear = clamp((scanP - idx * 0.1) / 0.35);
                if (appear <= 0.01) return null;
                const animPts = s.pts.map((pt, j) => {
                  const u = j / (s.pts.length - 1);
                  return {
                    x: pt.x + sway * u * (0.7 + (idx % 2) * 0.3),
                    y: pt.y + Math.cos((t - cutSprings) * 4.5 + idx + j) * 6 * u,
                  };
                });
                return (
                  <g key={idx} opacity={appear}>
                    {animPts.slice(0, -1).map((pt, j) => (
                      <path
                        key={j}
                        d={curvedSpringSegment(pt, animPts[j + 1], 4, 12)}
                        fill="none" stroke={s.col} strokeWidth={5.5} strokeLinecap="round"
                      />
                    ))}
                    {animPts.map((pt, j) => (
                      <circle
                        key={j}
                        cx={pt.x} cy={pt.y} r={j === 0 ? 8 : j === animPts.length - 1 ? 10 : 8}
                        fill={j === 0 ? "#FFFFFF" : j === animPts.length - 1 ? s.col : C.amber}
                        stroke={j === 0 ? s.col : "#FFFFFF"} strokeWidth={3}
                      />
                    ))}
                  </g>
                );
              })}
            </g>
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
  const bounce = Math.sin(t * 18) * 28;
  return (
    <StoryScene c={c} from={P.p4} to={P.p5} backdrop="classroom" zoom={[1.0, 1.05]} punch={[K.formula2, K.desastre]} enter="cut" exit="cut">
      <div style={{position: "absolute", left: 0, top: 0, width: W, height: 405, background: "#EDE3C6"}} />
      <HudVideo
        c={c} file="clip_hair_mud_girl.mp4" from={P.p4} to={P.p5}
        clipDurS={2.18} startFromS={0.1} clipEndS={2.15} y={435} h={385}
        label="FÓRMULA DE CLASSE SOLA → DESASTRE FÍSIC" accent={RED}
      />
      {/* Molles vermelles descontrolades sobreposades a les dues cues de la noia del clip HUD */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <path d={springPath(445, 580, 415, 710 + bounce, 5, 14)} fill="none" stroke={RED} strokeWidth={6} />
        <path d={springPath(545, 580, 575, 710 - bounce, 5, 14)} fill="none" stroke={RED} strokeWidth={6} />
        <circle cx={415} cy={710 + bounce} r={11} fill={RED} stroke="#FFFFFF" strokeWidth={3} />
        <circle cx={575} cy={710 - bounce} r={11} fill={RED} stroke="#FFFFFF" strokeWidth={3} />
      </svg>
      <Character
        c={c} kind="estudiant" framing="full" x={300} y={1560} scale={0.94}
        state="point" speaking lookAt={{x: 540, y: 620}}
        expr={E([P.p4, "surprised"], [K.formula2, "thinking"], [K.desastre, "shocked"])}
        reacts={[K.formula2, K.desastre]}
      />
      <Prop c={c} kind="examen" x={770} y={1220} scale={0.96} />
      <PillTag c={c} at={K.desastre - 0.1} until={P.p5} y={870} text="⚠️ DESASTRE AMB EL CABELL · T'HO EXPLIC AL FINAL" bg="rgba(7,9,14,0.94)" color={RED} border={C.amber} size={33} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 2 · CASC DE PLAYMOBIL VS. CADENA DE MOLLES I LLEI DE HOOKE ═════════════════

const P5: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutCount = 26.72; // Just després de "Playmobil" (26.72s), entra "perquè animar 100.000 pèls a mà és impossible"
  const cutTommy = 25.05;
  const playIn = 25.85;
  const playP = clamp(sp(c, playIn));
  const mercScale = lerp(1.02, 1.10, prog(t, P.p5, cutTommy));
  const tommyScale = lerp(1.02, 1.08, prog(t, cutTommy, cutCount));
  const tommyShiftX = lerp(0, -65, prog(t, playIn, playIn + 0.3, easeOutCubic));
  const claudeScale = lerp(1.02, 1.08, prog(t, cutCount, P.p6));
  const hairCountText = Math.round(lerp(1200, 100000, clamp(sp(c, cutCount)))).toLocaleString("de-DE");

  return (
    <StoryScene c={c} from={P.p5} to={P.p6} backdrop="room-night" mood="night" zoom={[1.0, 1.05]} punch={[K.playmobil, K.centMil, K.impossible]} enter="cut" exit="cut">
      <AbsoluteFill style={{background: "#07090E"}} />

      {/* Sub-tall 1a (23.55 - 25.05s): Mercedes Cortez (GTA Vice City 2002) - retrat 1:1 emmarcat sota els subtítols */}
      {t < cutTommy ? (
        <div style={{position: "absolute", left: 0, top: 395, width: W, height: 1080, overflow: "hidden"}}>
          <Img
            src={staticFile("media/gta6/old_gta_vc_mercedes.jpg")}
            style={{
              width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 8%",
              filter: "brightness(1.25) contrast(1.08)",
              transform: `scale(${mercScale})`,
            }}
          />
          <AbsoluteFill style={{background: "linear-gradient(180deg, rgba(7,9,14,0.85) 0%, rgba(7,9,14,0) 14%, rgba(7,9,14,0) 80%, rgba(7,9,14,0.92) 100%)"}} />
        </div>
      ) : null}

      {/* Sub-tall 1b (25.05 - 26.72s): Tommy Vercetti (GTA Vice City 2002) + aparició del Playmobil real al costat dret */}
      {t >= cutTommy && t < cutCount ? (
        <AbsoluteFill style={{overflow: "hidden"}}>
          <div style={{position: "absolute", left: 0, top: 395, width: W, height: 1080, overflow: "hidden"}}>
            <Img
              src={staticFile("media/gta6/old_gta_vc_tommy.jpg")}
              style={{
                width: "100%", height: "100%", objectFit: "cover", objectPosition: "46% 8%",
                transform: `translateX(${tommyShiftX}px) scale(${tommyScale})`,
              }}
            />
            <AbsoluteFill style={{background: "linear-gradient(180deg, rgba(7,9,14,0.85) 0%, rgba(7,9,14,0) 14%, rgba(7,9,14,0) 80%, rgba(7,9,14,0.92) 100%)"}} />
          </div>
          {t >= playIn ? (
            <div style={{
              position: "absolute", right: 28, top: 820, width: 325,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
              opacity: clamp((t - playIn) / 0.14),
              transform: `scale(${lerp(0.65, 1, playP)}) translateY(${lerp(40, 0, playP)}px)`,
            }}>
              <Img
                src={staticFile("media/gta6/playmobil_real.png")}
                style={{
                  width: 325, height: 520, objectFit: "contain",
                  filter: "drop-shadow(0 18px 34px rgba(0,0,0,0.85))",
                }}
              />
              <div style={{
                padding: "8px 22px", borderRadius: 14, background: "rgba(7,9,14,0.92)",
                border: `3px solid ${C.amber}`, fontFamily: MONO, fontSize: 24, fontWeight: 900,
                color: C.amber, letterSpacing: 1.4, boxShadow: "0 10px 24px rgba(0,0,0,0.65)",
              }}>
                PLAYMOBIL
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      ) : null}

      {t < cutCount ? (
        <>
          <PillTag c={c} at={P.p5 + 0.05} until={cutCount} y={1520} text="GTA VICE CITY (2002) · CABELL EN 1 SOL BLOC" bg="rgba(7,9,14,0.92)" color={C.amber} border={C.amber} size={32} />
          <div style={{
            position: "absolute", left: "50%", top: 1605, transform: "translate(-50%,-50%)",
            padding: "8px 22px", borderRadius: 14, background: "rgba(7,9,14,0.86)",
            border: `2px solid ${C.gray}88`, fontFamily: MONO, fontSize: 22, fontWeight: 800,
            color: C.gray, letterSpacing: 1.2, whiteSpace: "nowrap",
          }}>
            0 MOLLES · 100% RÍGID
          </div>
        </>
      ) : null}

      {/* Sub-tall 2 (26.72 - 30.13s): Claude (GTA III 2001) + Comptador 100.000 PÈLS A MÀ = IMPOSSIBLE */}
      {t >= cutCount ? (
        <AbsoluteFill style={{overflow: "hidden"}}>
          <div style={{position: "absolute", left: 0, top: 385, width: W, height: 615, overflow: "hidden"}}>
            <Img
              src={staticFile("media/gta6/old_gta_3_claude.jpg")}
              style={{
                width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 4%",
                transform: `scale(${claudeScale})`,
              }}
            />
            <AbsoluteFill style={{background: "linear-gradient(180deg, rgba(7,9,14,0.82) 0%, rgba(7,9,14,0) 16%, rgba(7,9,14,0.2) 72%, rgba(7,9,14,0.96) 100%)"}} />
          </div>
          <div style={{
            position: "absolute", left: 74, top: 1015, width: W - 148, padding: "26px 32px",
            borderRadius: 28, background: "rgba(7,9,14,0.92)", border: `4px solid ${RED}`,
            boxShadow: `0 22px 54px rgba(0,0,0,0.72), 0 0 34px ${RED}44`,
            display: "flex", flexDirection: "column", alignItems: "center", gap: 14,
          }}>
            <div style={{fontFamily: MONO, fontSize: 25, fontWeight: 800, color: C.gray, letterSpacing: 1.4}}>
              ANIMAR PÈL PER PÈL A MÀ (60 FPS):
            </div>
            <div style={{display: "flex", alignItems: "baseline", gap: 12}}>
              <span style={{fontFamily: MONO, fontSize: 64, fontWeight: 900, color: C.amber, fontVariantNumeric: "tabular-nums"}}>
                {hairCountText}
              </span>
              <span style={{fontFamily: MONO, fontSize: 44, fontWeight: 900, color: C.amber}}>pèls</span>
            </div>
            <div style={{
              padding: "10px 26px", borderRadius: 16, background: `${RED}24`, border: `3px solid ${RED}`,
              fontFamily: STORY_FONT, fontSize: 38, fontWeight: 900, color: RED,
            }}>
              ✕ ANIMAR-LOS A MÀ ÉS IMPOSSIBLE
            </div>
          </div>
          <Prop c={c} kind="consola" x={215} y={1665} scale={0.54} />
          <Prop c={c} kind="fire" x={215} y={1610} scale={0.44} />
        </AbsoluteFill>
      ) : null}
    </StoryScene>
  );
};

const P6: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const divP = prog(t, K.divideix - 0.1, K.molles2 + 0.2, easeOutCubic);
  const pulseFrac = prog(t, K.molles2 - 0.3, K.hooke + 0.6);
  const w = (t - P.p6) * 4.0;

  // 3 flocs corbats paral·lels seguint exactament les ones del cabell solt de la Lucia a l'esquerra
  const baseStrands: Array<Array<{x: number; y: number}>> = [
    [{x: 330, y: 475}, {x: 225, y: 600}, {x: 160, y: 740}, {x: 130, y: 895}, {x: 120, y: 1050}],
    [{x: 415, y: 460}, {x: 315, y: 580}, {x: 258, y: 710}, {x: 235, y: 850}, {x: 225, y: 995}, {x: 222, y: 1095}],
    [{x: 478, y: 465}, {x: 390, y: 585}, {x: 342, y: 720}, {x: 325, y: 865}, {x: 322, y: 1015}],
  ];
  const animatedStrands = baseStrands.map((pts, sIdx) =>
    pts.map((pt, i) => {
      const u = i / (pts.length - 1);
      return {
        x: pt.x + Math.sin(w - i * 0.55 + sIdx * 0.35) * (3 + 9 * u),
        y: pt.y + Math.cos(w * 0.9 - i * 0.4) * (2 + 4 * u),
      };
    }),
  );

  // Lupa tècnica inferior (x=68..1012, y=1120..1445) mostrant el floc protagonista dividit en N=7 segments
  const zoomNodes = Array.from({length: 7}, (_, i) => {
    const u = i / 6;
    const zx = lerp(155, 925, u);
    const zy = 1310 + Math.sin(w - i * 0.6) * (8 + 34 * u);
    return {x: zx, y: zy};
  });

  return (
    <StoryScene c={c} from={P.p6} to={P.p7} backdrop="room-night" mood="night" zoom={[1.0, 1.05]} punch={[K.divideix, K.molles2, K.hooke]} enter="cut" exit="cut">
      {/* Lucia amb cabellera solta llarga (sense cabells recollits!) */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={P.p6} to={P.p7}
        clipDurS={17.0} startFromS={1.55} clipEndS={3.85} fx={0.50} fy={0.34} zoom={1.14} darken={0.16}
      />

      {/* Molles il·luminades seguint la caiguda corba natural del cabell + lupa d'enginyeria a sota */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <defs>
          <filter id="p6Glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 1) 3 cadenes de molles corbades il·luminades damunt dels flocs solts reals */}
        <g filter="url(#p6Glow)">
          {animatedStrands.map((pts, sIdx) => {
            const isHero = sIdx === 1;
            const segCount = pts.length - 1;
            return (
              <g key={`strand-${sIdx}`}>
                {pts.slice(0, -1).map((pt, i) => {
                  const nxt = pts[i + 1];
                  const vis = clamp(divP * pts.length - i);
                  if (vis <= 0.01) return null;
                  const segPath = curvedSpringSegment(pt, nxt, 4, isHero ? 14 : 11);
                  const lit = Math.exp(-Math.pow((pulseFrac * segCount - i) * 1.1, 2));
                  const baseCol = i % 2 === 0 ? C.cyan : C.violet;
                  const glowCol = lit > 0.35 ? "#FFFFFF" : baseCol;
                  return (
                    <g key={`ov-s-${sIdx}-${i}`} opacity={vis * (isHero ? 1 : 0.85)}>
                      <path
                        d={segPath} fill="none" stroke={baseCol}
                        strokeWidth={isHero ? 13 : 9} strokeLinecap="round" opacity={0.35 + 0.35 * lit}
                      />
                      <path
                        d={segPath} fill="none" stroke={glowCol}
                        strokeWidth={isHero ? 5.5 : 4} strokeLinecap="round"
                      />
                    </g>
                  );
                })}
                {pts.map((pt, i) => {
                  const vis = clamp(divP * pts.length - i + 0.5);
                  if (vis <= 0.01) return null;
                  const lit = Math.exp(-Math.pow((pulseFrac * segCount - i) * 1.1, 2));
                  return (
                    <circle
                      key={`ov-n-${sIdx}-${i}`} cx={pt.x} cy={pt.y}
                      r={(isHero ? 11 : 8) + lit * 4}
                      fill={i === 0 ? C.amber : lit > 0.4 ? "#FFFFFF" : C.cyan}
                      stroke="#FFFFFF" strokeWidth={isHero ? 3.5 : 2.5} opacity={vis}
                    />
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Lupa circular sobre el floc protagonista + línies només pel costat esquerre (sense creuar la cara) */}
        <circle cx={240} cy={835} r={86} fill="rgba(0,245,212,0.10)" stroke={C.cyan} strokeWidth={5} />
        <path d="M 182 782 A 72 72 0 0 1 255 764" fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth={4} strokeLinecap="round" />
        <line x1={155} y1={855} x2={90} y2={1120} stroke={`${C.cyan}BB`} strokeWidth={3} strokeDasharray="10 8" />
        <line x1={318} y1={875} x2={445} y2={1120} stroke={`${C.cyan}BB`} strokeWidth={3} strokeDasharray="10 8" />

        {/* 2) Panell Lupa: Floc dividit en petits segments units per molles */}
        <rect x={68} y={1120} width={W - 136} height={325} rx={28} fill="rgba(7,9,14,0.92)" stroke={C.cyan} strokeWidth={3.5} />
        <text x={102} y={1170} fontFamily={MONO} fontSize={21} fontWeight={900} fill={C.cyan}>
          🔍 1 FLOC = N SEGMENTS + MOLLES (HOOKE · 60 FPS)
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
        c={c} from={P.p6 + 0.2} until={P.p7} side="right" y={1805} scale={0.82}
        pointAt={{x: 540, y: 1285}}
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
          flex: 1, padding: "18px 16px", borderRadius: 22, opacity: 0.58 + 0.42 * pForca,
          transform: `scale(${0.92 + 0.08 * pForca})`,
          background: "rgba(0,245,212,0.13)", border: `3px solid ${C.cyan}`, textAlign: "center",
        }}>
          <Tex tex="F_e" size={44} color={C.cyan} />
          <div style={{fontFamily: STORY_FONT, fontSize: 23, fontWeight: 800, color: "#FFFFFF", marginTop: 6}}>
            Força elàstica
          </div>
        </div>
        <div style={{
          flex: 1, padding: "18px 16px", borderRadius: 22, opacity: 0.58 + 0.42 * pRig,
          transform: `scale(${0.92 + 0.08 * pRig})`,
          background: "rgba(245,158,11,0.14)", border: `3px solid ${C.amber}`, textAlign: "center",
        }}>
          <Tex tex="-k" size={44} color={C.amber} />
          <div style={{fontFamily: STORY_FONT, fontSize: 23, fontWeight: 800, color: "#FFFFFF", marginTop: 6}}>
            Constant rigidesa
          </div>
        </div>
        <div style={{
          flex: 1, padding: "18px 16px", borderRadius: 22, opacity: 0.58 + 0.42 * pEst,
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
        <line x1={355} y1={eqY} x2={950} y2={eqY} stroke={`${C.gray}88`} strokeWidth={3} strokeDasharray="10 10" />
        <text x={950} y={eqY - 14} textAnchor="end" fontFamily={MONO} fontSize={22} fontWeight={700} fill={C.gray}>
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
        <text x={640} y={Math.max(eqY + 62, (eqY + curY) / 2 + 12)} fontFamily={MONO} fontSize={30} fontWeight={900} fill={C.violet}>
          Δx (estirament)
        </text>

        {/* Vector Força restauradora F_e = -k·Δx (cap amunt, cian) */}
        <line x1={310} y1={curY} x2={310} y2={curY - stretch * 0.95} stroke={C.cyan} strokeWidth={10} strokeLinecap="round" />
        <polygon points={`310,${curY - stretch * 0.95 - 18} 292,${curY - stretch * 0.95 + 14} 328,${curY - stretch * 0.95 + 14}`} fill={C.cyan} />
        <text x={280} y={curY - stretch * 0.45} textAnchor="end" fontFamily={MONO} fontSize={26} fontWeight={900} fill={C.cyan}>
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
    const x = lerp(495, 115, u) + Math.sin(phase) * (5 + 14 * u);
    const y = lerp(890, 975, u) + Math.cos(phase * 1.1) * (5 + 14 * u);
    return {x, y};
  });

  const chainPath = `M ${nodes.map((n) => `${n.x.toFixed(1)} ${n.y.toFixed(1)}`).join(" L ")}`;
  const chainLen = getLength(chainPath);
  const pulsePt = getPointAtLength(chainPath, pulseU * chainLen) ?? nodes[0];

  return (
    <StoryScene c={c} from={P.p8} to={P.p9} backdrop="city-night" mood="night" zoom={[1.0, 1.05]} punch={[K.descapotable, K.nus, K.viatja]} enter="cut" exit="cut">
      {/* Sub-tall 1 (43.87 - 45.20s): Lucia girant el cap amb la cabellera solta movent-se ("Quan el personatge gira el cap") */}
      <FocusClip
        c={c} file="gameplay_hair_salon_lucia.mp4" from={P.p8} to={cutConv}
        clipDurS={17.0} startFromS={0.3} clipEndS={1.7} fx={0.50} fy={0.36} zoom={1.14} darken={0.12}
        fadeIn={0.03} fadeOut={0.04}
      />
      <PillTag c={c} at={P.p8 + 0.05} until={cutConv} y={1390} text="1️⃣ QUAN GIRA EL CAP..." bg="rgba(7,9,14,0.9)" color={C.cyan} border={C.cyan} size={38} />

      {/* Sub-tall 2 (45.20 - 52.44s): Noia al descapotable al vent + cadena de 6 nusos i molles sobre la seva cua */}
      <FocusClip
        c={c} file="clip_hair_convertible_wind.mp4" from={cutConv} to={P.p9}
        clipDurS={2.2} startFromS={0.0} clipEndS={2.18} fx={0.28} fy={0.36} zoom={1.18} darken={0.14}
        fadeIn={0.03} fadeOut={0.08}
      />
      {t >= cutConv ? (
        <>
          {/* Pols lluminós amb estela (<Streak>) darrere dels nusos perquè mai tapi el número 5 */}
          <Streak c={c} lag={1.1} layers={5} op={0.35}>
            {() => (
              <div style={{position: "absolute", left: pulsePt.x - 14, top: pulsePt.y - 14}}>
                <Circle radius={14} fill={C.amber} />
              </div>
            )}
          </Streak>

          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            {/* Molles acoblades damunt de la cua rossa al vent */}
            {nodes.slice(0, -1).map((n, i) => {
              const nxt = nodes[i + 1];
              const active = pulseU * 5 >= i;
              return (
                <path
                  key={`conv-s-${i}`}
                  d={springPath(n.x, n.y, nxt.x, nxt.y, 4, 14)}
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
                    cx={n.x} cy={n.y} r={19}
                    fill={i === 0 ? C.amber : active ? C.amber : "#0D1526"}
                    stroke="#FFFFFF" strokeWidth={3.5}
                  />
                  <text x={n.x} y={n.y + 7} textAnchor="middle" fontFamily={MONO} fontSize={19} fontWeight={900} fill="#FFFFFF">
                    {i + 1}
                  </text>
                  {i === 0 ? (
                    <text x={n.x} y={n.y - 30} textAnchor="middle" fontFamily={MONO} fontSize={20} fontWeight={900} fill={C.amber}>
                      ARREL (1)
                    </text>
                  ) : null}
                  {i === 5 ? (
                    <text x={n.x} y={n.y + 42} textAnchor="middle" fontFamily={MONO} fontSize={20} fontWeight={900} fill={C.cyan}>
                      PUNTA (6)
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>

          {/* Esquema inferior de transmissió Nus 1 -> Nus 2 -> ... -> Nus 6 */}
          <div style={{
            position: "absolute", left: 68, top: 1185, width: W - 136, padding: "22px 26px",
            borderRadius: 26, background: "rgba(7,9,14,0.92)", border: `3.5px solid ${C.cyan}`,
            boxShadow: "0 18px 46px rgba(0,0,0,0.68)",
          }}>
            <div style={{fontFamily: MONO, fontSize: 22, fontWeight: 900, color: C.amber, marginBottom: 10}}>
              ⚡ PROPAGACIÓ DE LA TENSIÓ DE DALT A BAIX:
            </div>
            <div style={{fontFamily: STORY_FONT, fontSize: 24, fontWeight: 800, color: "#FFFFFF", lineHeight: 1.35}}>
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
    const y = 1205 - Math.cos(u * Math.PI * 6) * 132;
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const sinePath = pts.join(" ");
  const ev = evolvePath(drawP, sinePath);

  return (
    <MathScene c={c} from={P.p9} to={P.p10} enter="cut" exit="cut">
      <HudVideo
        c={c} file="clip_hair_mud_girl.mp4" from={P.p9} to={P.p10}
        clipDurS={2.18} startFromS={0.7} clipEndS={2.15} y={415} h={290}
        label="SI NOMÉS POSES F = −k · Δx" accent={RED}
      />
      <MathCard
        c={c} at={P.p9 + 0.15} until={P.p10} y={800}
        latex="F = -k \cdot \Delta x \implies x(t) = A\cos(\omega t)"
        label="MOVIMENT HARMÒNIC SIMPLE (M.H.S.) PERFECTE"
        color={RED} size={46}
      />

      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <rect x={76} y={960} width={W - 152} height={450} rx={26} fill="rgba(7,9,14,0.88)" stroke={`${RED}88`} strokeWidth={3} />
        {/* Envolupant d'amplitud constant +A i -A */}
        <line x1={130} y1={1055} x2={950} y2={1055} stroke={C.amber} strokeWidth={3} strokeDasharray="12 8" />
        <line x1={130} y1={1355} x2={950} y2={1355} stroke={C.amber} strokeWidth={3} strokeDasharray="12 8" />
        <line x1={130} y1={1205} x2={950} y2={1205} stroke={`${C.gray}66`} strokeWidth={2} />
        <text x={950} y={1002} textAnchor="end" fontFamily={MONO} fontSize={22} fontWeight={900} fill={C.amber}>
          +A (amplitud constant: no frena mai!)
        </text>
        <path d={sinePath} fill="none" stroke={RED} strokeWidth={8} strokeLinecap="round" {...ev} />
      </svg>

      <CabraExplica
        c={c} from={P.p9 + 0.12} until={P.p10} side="right" y={1760} scale={0.86}
        pointAt={{x: 540, y: 1185}}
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
  const {t} = c;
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
      {/* Fons amb clip_hair_rooftop_clean.mp4 (0.85..2.35s) on el cabell s'atura suaument sobre les espatlles */}
      <FocusClip
        c={c} file="clip_hair_rooftop_clean.mp4" from={P.p12} to={P.p13}
        clipDurS={2.35} startFromS={0.85} clipEndS={2.35} fx={0.50} fy={0.36} zoom={1.14}
        opacity={settlePhase ? 0.96 : 0.3} darken={settlePhase ? 0.12 : 0.45}
      />

      {/* Equació completa visible a la part superior fins que entra el pla net de les espatlles */}
      <MathCard
        c={c} at={P.p12 + 0.08} until={70.75} y={485}
        latex="F_{\text{total}} = -k \cdot \Delta x - b \cdot v"
        label="LLEI DE HOOKE + AMORTIMENT (ENERGIA DISSIPADA)"
        color={GREEN} size={52}
      />

      {/* Gràfica d'esmorteïment exponencial + corbes suaus sobre les espatlles reals */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <g transform={settlePhase ? "translate(0 700) scale(1 0.80)" : undefined}>
          <rect x={76} y={690} width={W - 152} height={340} rx={26} fill="rgba(7,9,14,0.88)" stroke={GREEN} strokeWidth={3.5} />
          <line x1={115} y1={860} x2={965} y2={860} stroke={`${C.gray}66`} strokeWidth={2} />
          <path d={envTop.join(" ")} fill="none" stroke={C.amber} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />
          <path d={envBot.join(" ")} fill="none" stroke={C.amber} strokeWidth={3} strokeDasharray="10 8" opacity={0.85} />
          <path d={dampedPath} fill="none" stroke={GREEN} strokeWidth={7} strokeLinecap="round" {...ev} />
          <text x={945} y={735} textAnchor="end" fontFamily={MONO} fontSize={21} fontWeight={900} fill={GREEN}>
            x(t) = A·e^(−γt)·cos(ωt) → 0
          </text>
        </g>

        {settlePhase ? (
          <g opacity={0.9}>
            <path d="M 315 710 Q 295 835 305 955" fill="none" stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
            <circle cx={305} cy={955} r={12} fill={GREEN} stroke="#FFFFFF" strokeWidth={3.5} />
            <path d="M 855 660 Q 875 805 865 950" fill="none" stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
            <circle cx={865} cy={950} r={12} fill={GREEN} stroke="#FFFFFF" strokeWidth={3.5} />
          </g>
        ) : null}
      </svg>

      <PillTag
        c={c} at={70.7} until={P.p13} y={1165}
        text="✓ S'ATURA SUAUMENT SOBRE LES ESPATLLES"
        bg="rgba(7,9,14,0.92)" color={GREEN} border={GREEN} size={34}
      />
    </MathScene>
  );
};

// ═════════════════ BLOC 4 · CLIFFHANGER PART 4 (POLICIA) + CTA + BUCLE ═════════════════

const P13: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cutHidden = 80.93; // Just després de "per saber si t'ha vist" (80.93s), entra "o si estàs amagat darrere seu"
  const mysteryVis = win(t, K.selectivitat - 0.3, cutHidden, 0.12, 0.12);
  const mysteryPulse = 0.78 + 0.22 * Math.sin(t * 7);

  return (
    <StoryScene c={c} from={P.p13} to={P.p14} backdrop="street" zoom={[1.0, 1.05]} punch={[K.selectivitat, K.policia, K.amagat]} enter="cut" exit="cut">
      {/* Sub-tall 1 (73.37 - 80.93s): Policia detectant el jugador a peu ("per saber si t'ha vist") - SENSE SPOILER DE FÓRMULA */}
      <FocusClip
        c={c} file="gameplay_police_on_foot_sight.mp4" from={P.p13} to={cutHidden}
        clipDurS={11.0} startFromS={2.2} clipEndS={9.8} fx={0.48} fy={0.46} zoom={1.08} darken={0.16}
        fadeIn={0.04} fadeOut={0.04}
      />
      {t < cutHidden ? (
        <>
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            {/* Con de visió radar vermell des del policia cap al protagonista */}
            <polygon points="630,1025 180,860 180,1170" fill={`${RED}2E`} stroke={RED} strokeWidth={4} strokeDasharray="14 8" />
            <line x1={630} y1={1025} x2={215} y2={1015} stroke={C.cyan} strokeWidth={7} strokeLinecap="round" strokeDasharray="12 8" />
            <circle cx={630} cy={1025} r={13} fill={RED} stroke="#FFFFFF" strokeWidth={4} />
            <circle cx={215} cy={1015} r={13} fill={C.cyan} stroke="#FFFFFF" strokeWidth={4} />
          </svg>
          <PillTag
            c={c} at={P.p13 + 0.1} until={cutHidden} x={735} y={895}
            text="🚔 POLICIA" bg="rgba(7,9,14,0.9)" color={RED} border={RED} size={28}
          />
          <PillTag
            c={c} at={P.p13 + 0.15} until={cutHidden} x={275} y={815}
            text="👁️ T'HA VIST?!" bg="rgba(7,9,14,0.92)" color={C.cyan} border={C.cyan} size={30}
          />
          {mysteryVis > 0.01 ? (
            <div style={{
              position: "absolute", left: 74, top: 1285, width: W - 148, padding: "24px 30px",
              borderRadius: 28, background: "rgba(7,9,14,0.93)", border: `4px solid ${C.amber}`,
              boxShadow: `0 22px 54px rgba(0,0,0,0.75), 0 0 36px ${C.amber}44`,
              display: "flex", flexDirection: "column", alignItems: "center", gap: 14,
              opacity: mysteryVis,
            }}>
              <div style={{fontFamily: MONO, fontSize: 22, fontWeight: 900, color: C.cyan, letterSpacing: 1.3}}>
                MATEMÀTIQUES DE SELECTIVITAT · PART 4
              </div>
              <div style={{
                padding: "12px 30px", borderRadius: 18,
                background: "rgba(245,158,11,0.14)", border: `3px dashed ${C.amber}`,
                fontFamily: MONO, fontSize: 34, fontWeight: 900, color: C.amber,
                letterSpacing: 1.6, opacity: mysteryPulse,
              }}>
                🔒 FÓRMULA SECRETA · ???
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {/* Sub-tall 2 (80.93 - 82.38s): Obstacle / darrere del cotxe policial ("o si estàs amagat darrere seu") - SENSE SPOILER */}
      <FocusClip
        c={c} file="gameplay_police_behind_wall.mp4" from={cutHidden} to={P.p14}
        clipDurS={10.0} startFromS={5.5} clipEndS={7.5} fx={0.46} fy={0.48} zoom={1.08} darken={0.16}
        fadeIn={0.03} fadeOut={0.08}
      />
      {t >= cutHidden ? (
        <>
          <PillTag
            c={c} at={cutHidden + 0.02} until={P.p14} y={860}
            text="🛡️ VISIÓ BLOQUEJADA" bg="rgba(7,9,14,0.92)" color={C.amber} border={C.amber} size={34}
          />
          <PillTag
            c={c} at={cutHidden + 0.02} until={P.p14} y={1340}
            text="🔒 AMAGAT DARRERE SEU · COM HO SAP?"
            bg="rgba(7,9,14,0.92)" color={GREEN} border={GREEN} size={36}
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
      <AbsoluteFill style={{background: "#07090E"}} />
      <FocusClip
        c={c} file="gameplay_police_car_chase.mp4" from={P.p14} to={P.p15}
        clipDurS={10.0} startFromS={0.0} clipEndS={3.2} fx={0.5} fy={0.5} zoom={1.08} opacity={0.75} darken={0.35}
      />
      <PillTag c={c} at={P.p14 + 0.05} until={P.p15} y={565} text="PRÒXIMAMENT · PART 4: LA POLICIA" bg={C.violet} color="#FFFFFF" border={C.cyan} size={42} rot={-2} />
      <Character
        c={c} kind="estudiant" framing="bust" x={210} y={1155} scale={0.90}
        state="point" speaking lookAt={{x: 540, y: 1500}}
        expr={E([P.p14, "happy"], [K.segueix, "wink"])}
        reacts={[K.part4, K.segueix]}
      />
      <CabraExplica
        c={c} from={P.p14 + 0.08} until={P.p15} side="right" y={1820} scale={0.82}
        pointAt={{x: 540, y: 1500}}
        gestures={[{at: P.p14, g: "celebrate"}, {at: K.part4, g: "thumbsUp"}, {at: K.segueix, g: "point"}]}
        expr={E([P.p14, "happy"], [K.segueix, "wink"])}
      />
      <FollowCTA c={c} likeTime={P.p14 + 0.15} followTime={K.segueix - 0.35} label="SEGUEIX-ME" y={1500} />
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
      {showSubtitles && c.frame > 0 ? <CleanCaptions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
