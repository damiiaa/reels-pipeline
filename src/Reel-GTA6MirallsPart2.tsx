/**
 * Reel-GTA6MirallsPart2: Els 4 reflexos del GTA 6 explicats amb Òptica de Selectivitat:
 * Ray-Tracing (reversibilitat de la llum), Llei de Reflexió (θ_i = θ_r), Miralls Convexos
 * (camp visual, punts morts, equació dels miralls esfèrics 1/s' + 1/s = 1/f amb f < 0 i
 * augment lateral m = -s'/s).
 * Estètica v2: clips reals de GTA 6 / GTA V / pàrquing nets a pantalla completa 9:16
 * + simulacions tècniques neó (`MathScene`) amb `@remotion/paths`, `@remotion/shapes`,
 * `@remotion/motion-blur`, `Tex`/`FormulaBox` (KaTeX), `Odometer` i `CabraExplica`.
 * Bucle perfecte cap al fotograma 0 ("En aquest sol fotograma de GTA 6...").
 */
import React, {useMemo} from "react";
import {AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import {Circle} from "@remotion/shapes";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, easeOutCubic, easeInCubic, easeInOutCubic,
  Glows, Character, CabraExplica, FollowCTA, Prop, StoryScene, MathScene, Captions, Flash,
  ReelStageV2, Odometer, Tex, FormulaBox, STORY_FONT,
  type Ctx, type Sfx, type ExprKey, type Expression, type CharacterKind, type BodyState,
} from "./lib/reelKit";

// ───────────── claus temporals (derivades de src/generated/timing.json · 1.19x -> 89.25s) ─────────────
const KEY_SPEC = {
  reflexos: ["reflexos", 2.19, 2.55],
  explotar: ["explotar", 3.28, 3.7],
  selectivitat: ["selectivitat", 7.08, 7.5],
  ulleres: ["ulleres", 9.5, 9.95],
  finestreta: ["finestreta", 10.69, 11.2],
  retrovisors: ["retrovisors", 12.51, 13.0],
  fora: ["fora", 13.76, 14.15],
  mentint: ["mentint", 14.71, 15.15],
  falla: ["falla", 17.97, 18.35],
  final: ["final", 19.87, 20.15],
  borrosos: ["borrosos", 22.12, 22.55],
  bilions: ["bilions", 24.16, 24.55],
  rebots: ["rebots", 28.03, 28.45],
  fondria: ["fondria", 30.84, 31.3],
  rayTracing: ["ray-tracing", 32.98, 33.55],
  reves: ["reves", 35.09, 35.45],
  reversible: ["reversible", 36.8, 37.25],
  mirall: ["mirall", 40.9, 41.3],
  reflexio: ["reflexio", 41.97, 42.45],
  convex: ["convex", 51.16, 51.6],
  parquing: ["parquing", 54.19, 54.55],
  escampen: ["escampen", 56.28, 56.7],
  visual: ["visual", 57.7, 58.1],
  morts: ["morts", 59.09, 59.28],
  esferics: ["esferics", 60.55, 61.0],
  negativa: ["negativa", 64.18, 64.6],
  virtual: ["virtual", 66.09, 66.5],
  petita: ["petita", 67.56, 68.0],
  petit: ["petit", 70.59, 71.0],
  enfora: ["enfora", 71.84, 72.2],
  famosa: ["famosa", 74.84, 75.25],
  prop: ["prop", 77.18, 77.6],
  batxillerat: ["batxillerat", 81.6, 82.05],
  cabell: ["cabell", 83.04, 83.45],
  part3: ["3", 85.61, 85.75],
  segueix: ["segueix-me", 85.8, 86.2],
  cotxe: ["cotxe", 88.17, 88.5],
  perque: ["perque", 88.67, 88.95],
} as const;

const KEYWORDS = new Set([
  "GTA", "6", "quatre", "reflexos", "explotar", "òptica", "Selectivitat", "ulleres", "finestreta",
  "retrovisors", "mentint", "distància", "trampa", "falla", "borrosos", "bilions", "raigs",
  "rebots", "fondria", "Ray-Tracing", "revés", "reversible", "reflexió", "incidència", "convex",
  "pàrquing", "escampen", "visual", "morts", "esfèrics", "augment", "negativa", "virtual", "dreta",
  "petita", "cervell", "enfora", "prop", "Física", "Batxillerat", "cabell", "3", "Segueix-me", "perquè",
]);

type Keys = Record<keyof typeof KEY_SPEC & string, number>;
type Cx = Ctx<Keys>;

/** Tall d'escenes (mateix tall que src/generated/timing.json · 1.19x -> 89.25s). */
const P = {
  p1: 0, p2: 7.55, p3: 13.12, p4: 15.96, p5: 20.17, p6: 22.61, p7: 31.94, p8: 35.5,
  p9: 47.23, p10: 54.63, p11: 59.3, p12: 68.65, p13: 72.24, p14: 78.03, p15: 84.56, p16: 87.04, end: 89.9,
} as const;

const buildSfx = (K: Keys): Sfx[] => [
  // Bloc 1: Hook + 4 reflexos + trampa PAU
  {file: "whoosh", at: K.reflexos, vol: 0.84},
  {file: "alert", at: K.explotar, vol: 0.88},
  {file: "impact", at: K.selectivitat, vol: 0.94},
  {file: "pop", at: K.ulleres, vol: 0.86},
  {file: "pop", at: K.finestreta, vol: 0.86, rate: 1.08},
  {file: "whoosh", at: K.retrovisors, vol: 0.86},
  {file: "swipe", at: K.fora, vol: 0.84},
  {file: "alert", at: K.mentint, vol: 0.9},
  {file: "alert", at: K.falla, vol: 0.88},
  {file: "click", at: K.final, vol: 0.84},
  // Bloc 2: Miralls borrosos + Ray-Tracing + Reflexió
  {file: "pop", at: K.borrosos, vol: 0.86},
  {file: "click", at: K.bilions, vol: 0.88},
  {file: "pop", at: K.rebots, vol: 0.84},
  {file: "alert", at: K.fondria, vol: 0.94},
  {file: "whoosh", at: K.rayTracing, vol: 0.88},
  {file: "impact", at: K.reves, vol: 0.92},
  {file: "pop", at: K.reversible, vol: 0.86},
  {file: "whoosh", at: K.mirall, vol: 0.86},
  {file: "impact", at: K.reflexio, vol: 0.94},
  // Bloc 3: Mirall convex + Òptica PAU + Cervell + Frase
  {file: "impact", at: K.convex, vol: 0.92},
  {file: "swipe", at: K.parquing, vol: 0.86},
  {file: "whoosh", at: K.escampen, vol: 0.86},
  {file: "pop", at: K.visual, vol: 0.86},
  {file: "click", at: K.morts, vol: 0.84},
  {file: "pop", at: K.esferics, vol: 0.86},
  {file: "alert", at: K.negativa, vol: 0.88},
  {file: "click", at: K.virtual, vol: 0.84},
  {file: "pop", at: K.petita, vol: 0.88},
  {file: "pop", at: K.petit, vol: 0.86},
  {file: "whoosh", at: K.enfora, vol: 0.86},
  {file: "pop", at: K.famosa, vol: 0.86},
  {file: "impact", at: K.prop, vol: 0.94},
  // Bloc 4: Cliffhanger Part 3 + CTA + Bucle
  {file: "whoosh", at: K.batxillerat, vol: 0.86},
  {file: "impact", at: K.cabell, vol: 0.92},
  {file: "pop", at: K.part3, vol: 0.9},
  {file: "click", at: K.segueix, vol: 0.95, rate: 1.15},
  {file: "whoosh", at: K.cotxe, vol: 0.86},
  {file: "impact", at: K.perque, vol: 0.9},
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
  c, lag = 1.2, layers = 5, op = 0.42, children,
}) => (
  <Trail lagInFrames={lag} layers={layers} trailOpacity={op}><Live c={c}>{children}</Live></Trail>
);

const BgClip: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number; opacity?: number;
  startFromS?: number; clipEndS?: number; darken?: number; scale?: number;
  objectPosition?: string; transformOrigin?: string;
}> = ({
  c, file, from, to, clipDurS, opacity = 1, startFromS = 0, clipEndS,
  darken = 0.16, scale = 1.04, objectPosition = "50% 50%", transformOrigin = "50% 50%",
}) => {
  const vis = win(c.t, from, to, 0.12, 0.14);
  if (vis <= 0.005) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.2) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(15, Math.floor((effectiveEnd - startFromS - 0.1) * c.fps));
  const startF = Math.round(startFromS * c.fps);
  return (
    <AbsoluteFill style={{opacity: vis * opacity, overflow: "hidden"}}>
      <Sequence from={fromF} durationInFrames={durF} layout="none">
        <Loop durationInFrames={loopF}>
          <OffthreadVideo
            src={staticFile(`media/gta6/${file}`)}
            startFrom={startF}
            muted
            style={{
              width: W, height: H, objectFit: "cover", objectPosition,
              transform: `scale(${scale})`, transformOrigin,
            }}
          />
        </Loop>
      </Sequence>
      {darken > 0 ? (
        <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(7,9,14,${darken + 0.2}) 0%, rgba(7,9,14,${darken * 0.25}) 34%, rgba(7,9,14,${darken * 0.3}) 72%, rgba(7,9,14,${darken + 0.22}) 100%)`}} />
      ) : null}
    </AbsoluteFill>
  );
};

const HudVideo: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number; label: string;
  startFromS?: number; clipEndS?: number; objectPosition?: string; y?: number; h?: number; accent?: string;
}> = ({
  c, file, from, to, clipDurS, label, startFromS = 0, clipEndS,
  objectPosition = "50% 50%", y = 425, h = 340, accent = C.cyan,
}) => {
  const vis = win(c.t, from, to, 0.18, 0.18);
  if (vis <= 0.01) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.2) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(15, Math.floor((effectiveEnd - startFromS - 0.1) * c.fps));
  const startF = Math.round(startFromS * c.fps);
  const s = 0.94 + 0.06 * clamp(sp(c, from));
  return (
    <div style={{
      position: "absolute", left: 76, top: y, width: W - 152, height: h,
      borderRadius: 28, overflow: "hidden", opacity: vis,
      border: `3px solid ${accent}88`, background: "#060B14",
      boxShadow: `0 18px 46px rgba(0,0,0,0.65), 0 0 32px ${accent}33`,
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
        position: "absolute", top: 14, left: 16, padding: "6px 16px", borderRadius: 12,
        background: "rgba(7,9,14,0.82)", border: `2px solid ${accent}AA`,
        fontFamily: MONO, fontSize: 22, fontWeight: 800, color: accent, letterSpacing: 1.5,
      }}>
        ● {label}
      </div>
    </div>
  );
};

const PillTag: React.FC<{
  c: Cx; at: number; until?: number; x?: number; y: number; text: string;
  bg?: string; color?: string; size?: number; rot?: number; border?: string;
}> = ({c, at, until = Infinity, x = W / 2, y, text, bg = "rgba(7,9,14,0.86)", color = "#FFFFFF", size = 40, rot = 0, border = C.cyan}) => {
  const o = win(c.t, at, until, 0.1, 0.16);
  if (o <= 0.01) return null;
  const s = clamp(sp(c, at));
  return (
    <div style={{
      position: "absolute", left: x, top: y, opacity: o,
      transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.65 + 0.35 * s})`,
      background: bg, color, border: `3.5px solid ${border}`, borderRadius: 22,
      padding: "14px 30px", fontFamily: STORY_FONT, fontWeight: 900, fontSize: size,
      letterSpacing: 0.6, whiteSpace: "nowrap",
      boxShadow: `0 12px 32px rgba(0,0,0,0.48), 0 0 26px ${border}44`,
    }}>
      {text}
    </div>
  );
};

const Badge: React.FC<{
  c: Cx; x?: number; y?: number; kind?: CharacterKind; expr: ExprKey[]; state?: BodyState;
  r?: number; ring?: string; from: number; until?: number;
}> = ({c, x = 132, y = 1650, kind = "cientific", expr, state = "idle", r = 88, ring = C.cyan, from, until = Infinity}) => {
  const e = clamp(sp(c, from)) * win(c.t, from, until, 0, 0.2);
  if (e <= 0.01) return null;
  return (
    <div style={{
      position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%",
      overflow: "hidden", boxSizing: "border-box", border: `6px solid ${ring}`, background: "#0F182B",
      transform: `scale(${e})`, boxShadow: `0 0 30px ${ring}AA`,
    }}>
      <div style={{position: "absolute", left: -(x - r + 6), top: -(y - r + 6), width: W, height: H}}>
        <Character c={c} kind={kind} framing="face" x={x} y={y} scale={(r / 84) * 0.68} expr={expr} state={state} />
      </div>
    </div>
  );
};

/**
 * Vídeo 16:9 enfocat amb precisió matemàtica al punt normalitzat (fx, fy) ∈ [0..1]×[0..1]
 * del fotograma original, centrat a (tx, ty) amb escala `zoom` i sense bandes negres.
 */
const FocusClip: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number;
  fx: number; fy: number; zoom?: number; tx?: number; ty?: number;
  startFromS?: number; clipEndS?: number; darken?: number; opacity?: number;
}> = ({
  c, file, from, to, clipDurS, fx, fy, zoom = 1.2, tx = W / 2, ty = H / 2,
  startFromS = 0, clipEndS, darken = 0.14, opacity = 1,
}) => {
  const vis = win(c.t, from, to, 0.12, 0.14);
  if (vis <= 0.005) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.2) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(15, Math.floor((effectiveEnd - startFromS - 0.1) * c.fps));
  const startF = Math.round(startFromS * c.fps);
  const vw = (H * 16) / 9; // 3413.33px
  const vh = H; // 1920px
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
        <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(7,9,14,${darken + 0.2}) 0%, rgba(7,9,14,${darken * 0.22}) 32%, rgba(7,9,14,${darken * 0.25}) 72%, rgba(7,9,14,${darken + 0.22}) 100%)`}} />
      ) : null}
    </AbsoluteFill>
  );
};

// ═════════════════ BLOC 1 · HOOK 4 REFLEXOS + PREGUNTA TRAMPA ═════════════════
const P1: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const showExam = t >= K.selectivitat - 0.15;
  const examP = prog(t, K.selectivitat - 0.1, K.selectivitat + 0.35, easeOutCubic);
  return (
    <>
      <StoryScene c={c} from={P.p1} to={P.p2} backdrop="city-night" mood="night" zoom={[1.0, 1.05]} punch={[K.reflexos, K.explotar, K.selectivitat]} enter="cut" exit="cut">
        {/* Fotograma icònic de GTA 6 centrat exactament als dos retrovisors (x=38%, y=46%) */}
        <FocusClip c={c} file="clip_trailer2_mirror.mp4" from={P.p1} to={3.55} clipDurS={5.3} startFromS={1.1} fx={0.39} fy={0.48} zoom={1.08} darken={0.14} />
        <FocusClip c={c} file="clip_mirror_closeup_rt.mp4" from={3.45} to={P.p2} clipDurS={5.3} startFromS={1.15} fx={0.37} fy={0.62} zoom={1.38} darken={0.14} />
        {showExam ? (
          <Prop c={c} kind="examen" x={540} y={1450 - examP * 120} scale={1.22} label="ÒPTICA PAU" from={K.selectivitat - 0.1} />
        ) : null}
        <PillTag c={c} at={K.selectivitat} until={P.p2} y={760} text="EXERCICI DE SELECTIVITAT" bg={RED} color="#FFFFFF" border="#FFE08A" size={42} rot={2} />
      </StoryScene>
      <Flash c={c} at={K.explotar} dur={0.18} color={C.amber} max={0.28} />
      <Flash c={c} at={K.selectivitat} dur={0.22} color={RED} max={0.34} />
    </>
  );
};

const P2: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const glassZoom = prog(t, P.p2, 10.35, easeOutCubic);
  return (
    <StoryScene c={c} from={P.p2} to={P.p3} backdrop="city-night" mood="night" zoom={[1.0, 1.04]} punch={[K.ulleres, K.finestreta, K.retrovisors]} enter="cut" exit="cut">
      {/* 1) Ulleres de sol d'en Jason (coordenades exactes x=85.5%, y=11% amb zoom 2.1x) */}
      <FocusClip c={c} file="clip_mirror_closeup_rt.mp4" from={P.p2} to={10.45} clipDurS={5.3} startFromS={1.15} fx={0.86} fy={0.13} zoom={lerp(1.75, 2.25, glassZoom)} ty={920} darken={0.1} />
      {/* 2) Núvols reflectits a la finestreta del cotxe (x=62%, y=78%, vidre lateral inferior-dreta) */}
      <FocusClip c={c} file="clip_mirror_closeup_rt.mp4" from={10.35} to={12.18} clipDurS={5.3} startFromS={1.55} fx={0.58} fy={0.82} zoom={1.55} ty={1020} darken={0.1} />
      {/* 3) Els dos retrovisors a l'hora (interior dalt x=41% y=12% + exterior baix x=37% y=66%) */}
      <FocusClip c={c} file="clip_mirror_closeup_rt.mp4" from={12.08} to={P.p3} clipDurS={5.3} startFromS={2.1} fx={0.38} fy={0.44} zoom={1.06} darken={0.1} />
    </StoryScene>
  );
};

const P3: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const zoomP = prog(t, P.p3, P.p4, easeInOutCubic);
  return (
    <>
      <StoryScene c={c} from={P.p3} to={P.p4} backdrop="city-night" mood="night" zoom={[1.0, 1.03]} punch={[K.fora, K.mentint]} enter="cut" exit="cut">
        {/* Zoom directe sobre el retrovisor exterior exacte (x=37%, y=66%) */}
        <FocusClip c={c} file="clip_mirror_closeup_rt.mp4" from={P.p3} to={P.p4} clipDurS={5.3} startFromS={2.2} fx={0.37} fy={0.66} zoom={lerp(1.55, 2.35, zoomP)} darken={0.12} />
      </StoryScene>
      <Flash c={c} at={K.mentint} dur={0.18} color={RED} max={0.32} />
    </>
  );
};

const P4: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const isEnd = t >= K.final - 0.2;
  return (
    <StoryScene c={c} from={P.p4} to={P.p5} backdrop="classroom" mood="warm" zoom={[1.03, 1.14]} punch={[K.falla, K.final]} enter="cut" exit="cut">
      <Prop c={c} kind="whiteboard" x={540} y={980} scale={0.9} />
      <Character c={c} kind="estudiant" framing="bust" x={300} y={1280} scale={1.08} state={isEnd ? "point" : "facepalm"} speaking
        lookAt={{x: 720, y: 1120}} expr={E([P.p4, "scared"], [K.falla, "shocked"], [K.final - 0.15, "wink"])} reacts={[K.falla, K.final]} />
      <Prop c={c} kind="examen" x={760} y={1540} scale={1.08} label="FALLADA!" from={P.p4 + 0.1} />
      <PillTag c={c} at={K.falla} until={P.p5} y={540} text="⚠️ PREGUNTA TRAMPA D'ÒPTICA" bg={C.amber} color="#171005" border="#FFFFFF" size={40} rot={-2} />
      <PillTag c={c} at={K.final - 0.1} until={P.p5} y={1680} text="HO VEIEM AL FINAL ↓" bg="rgba(7,9,14,0.9)" color={C.cyan} border={C.cyan} size={38} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 2 · BORROSOS VS RAY-TRACING I REFLEXIÓ ═════════════════
const P5: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p5} to={P.p6} backdrop="city-night" mood="cold" zoom={[1.0, 1.05]} punch={[K.borrosos]} enter="cut" exit="cut">
      {/* Enquadrat exactament sobre el mirall retrovisor borrós de GTA V (x=86%, y=41%) sense cap text extern */}
      <FocusClip c={c} file="gameplay_gta5_blurry_mirror.mp4" from={P.p5} to={P.p6} clipDurS={8.0} startFromS={1.0} clipEndS={3.75} fx={0.85} fy={0.42} zoom={1.58} darken={0.12} />
      <PillTag c={c} at={P.p5 + 0.1} until={P.p6} y={485} text="GTA V · MIRALLS BORROSOS" bg="rgba(7,9,14,0.86)" color={C.amber} border={C.amber} size={36} />
    </StoryScene>
  );
};

const P6: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const hot = t >= K.fondria - 0.35;
  const countP = prog(t, K.bilions - 0.2, K.fondria + 0.2, easeInCubic);
  const rays = Math.round(lerp(15000, 1000000000, countP));
  const buildings = [
    {x: 70, w: 130, h: 310},
    {x: 215, w: 145, h: 430},
    {x: 375, w: 125, h: 360},
    {x: 515, w: 155, h: 470},
    {x: 685, w: 135, h: 380},
    {x: 835, w: 175, h: 330},
  ];
  const groundY = 1580;
  return (
    <>
      <MathScene c={c} from={P.p6} to={P.p7} punch={[K.bilions, K.rebots, K.fondria]} enter="cut" exit="cut">
        {/* Sol disparant raigs que il·luminen i reboten sobre una ciutat */}
        <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
          <Glows />
          <circle cx={540} cy={700} r={58} fill={C.amber} filter="url(#glow)" />
          <circle cx={540} cy={700} r={34} fill="#FFF6C2" />
          {/* Raigs del sol baixant i rebotant contra els edificis de la ciutat */}
          {buildings.map((b, i) => {
            const topY = groundY - b.h;
            const hitX = b.x + b.w * 0.5;
            const pRay = ((t * 1.4 + i * 0.17) % 1);
            const bx = lerp(540, hitX, pRay);
            const by = lerp(700, topY, pRay);
            const bounceX = hitX + (i - 2.5) * 95;
            const bounceY = topY - 120 - (i % 2) * 55;
            return (
              <g key={`ray-${i}`}>
                <line x1={540} y1={700} x2={hitX} y2={topY} stroke={hot ? RED : C.amber} strokeWidth={4} opacity={0.62} strokeLinecap="round" />
                <line x1={hitX} y1={topY} x2={bounceX} y2={bounceY} stroke={hot ? RED : C.cyan} strokeWidth={3.5} strokeDasharray="10 8" opacity={0.55} />
                <circle cx={bx} cy={by} r={8} fill="#FFF6C2" filter="url(#glow)" />
                <circle cx={hitX} cy={topY} r={10} fill={hot ? RED : C.amber} opacity={0.75} />
              </g>
            );
          })}
          {/* Raigs addicionals en totes direccions */}
          {Array.from({length: 18}, (_, i) => {
            const ang = (i / 18) * Math.PI * 2 + t * 0.35;
            const len = 110 + ((i * 47 + t * 220) % 210);
            return <line key={`sp-${i}`} x1={540} y1={700} x2={540 + Math.cos(ang) * len} y2={700 + Math.sin(ang) * len * 0.65} stroke={hot ? RED : C.amber} strokeWidth={2.5} opacity={0.35} />;
          })}
          {/* Silueta de la ciutat il·luminada pels raigs */}
          {!hot ? (
            <g>
              {buildings.map((b, i) => {
                const topY = groundY - b.h;
                return (
                  <g key={`b-${i}`}>
                    <rect x={b.x} y={topY} width={b.w} height={b.h} rx={10} fill="#101B2E" stroke={C.cyan} strokeWidth={3.5} />
                    {/* Terrat il·luminat pel sol */}
                    <line x1={b.x + 4} y1={topY + 2} x2={b.x + b.w - 4} y2={topY + 2} stroke={C.amber} strokeWidth={6} filter="url(#glow)" />
                    {/* Finestres */}
                    {Array.from({length: 4}, (_, r) =>
                      Array.from({length: 3}, (_, col) => {
                        const wx = b.x + 18 + col * ((b.w - 36) / 3);
                        const wy = topY + 28 + r * 58;
                        if (wy + 34 > groundY - 20) return null;
                        const lit = (i + r + col) % 2 === 0;
                        return <rect key={`${r}-${col}`} x={wx} y={wy} width={22} height={32} rx={4} fill={lit ? "#FFE08A" : "#1E293B"} opacity={lit ? 0.85 : 0.7} />;
                      }),
                    )}
                  </g>
                );
              })}
              <line x1={40} y1={groundY} x2={W - 40} y2={groundY} stroke={C.cyan} strokeWidth={5} />
            </g>
          ) : null}
        </svg>
        <div style={{position: "absolute", top: 455, left: 0, width: W, display: "flex", flexDirection: "column", alignItems: "center"}}>
          <div style={{fontFamily: MONO, fontSize: 28, fontWeight: 800, color: hot ? RED : C.amber, letterSpacing: 3}}>RAIGS DE LLUM A CALCULAR</div>
          <div style={{display: "flex", alignItems: "baseline", gap: 14}}>
            <Odometer c={c} start={K.bilions - 0.2} from={15000} value={rays} size={74} color={hot ? RED : "#FFFFFF"} />
            <span style={{fontFamily: MONO, fontSize: 38, fontWeight: 800, color: hot ? RED : C.amber}}>raigs/s</span>
          </div>
        </div>
        {/* La consola fonent-se només apareix al final just quan diu "la targeta gràfica es fondria a l'instant" */}
        {hot ? (
          <>
            <Prop c={c} kind="consola" x={540} y={1560} scale={1.04} variant="overheat" value={1} />
            <Prop c={c} kind="fire" x={450} y={1280} scale={0.78} value={1} />
            <Prop c={c} kind="fire" x={630} y={1310} scale={0.72} value={0.9} />
            <PillTag c={c} at={K.fondria - 0.15} until={P.p7} y={970} text="🔥 TARGETA GRÀFICA FOSA!" bg={RED} color="#FFFFFF" border="#FFE08A" size={42} rot={-2} />
          </>
        ) : null}
        <Badge c={c} kind="estudiant" ring={hot ? RED : C.amber} from={P.p6 + 0.1} until={P.p7} expr={E([P.p6, "shocked"], [K.fondria, "scared"])} />
      </MathScene>
      <Flash c={c} at={K.fondria} dur={0.24} color={RED} max={0.4} />
    </>
  );
};

const P7: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const revP = prog(t, K.rayTracing, K.reves + 0.35, easeOutCubic);
  const pathRev = "M 210 1160 L 540 1160 L 870 1160";
  const ev = evolvePath(revP, pathRev);
  const pt = getPointAtLength(pathRev, getLength(pathRev) * Math.max(0.02, revP));
  return (
    <>
      <MathScene c={c} from={P.p7} to={P.p8} punch={[K.rayTracing, K.reves]} enter="cut" exit="cut">
        <HudVideo c={c} file="clip_mirror_closeup_rt.mp4" from={P.p7} to={P.p8} clipDurS={5.3} startFromS={1.15} objectPosition="20% 58%" label="GTA 6 · RAY-TRACING" y={425} h={340} accent={C.cyan} />
        <PillTag c={c} at={K.rayTracing - 0.1} until={P.p8} y={890} text="ÒPTICA AL REVÉS" bg={C.violet} color="#FFFFFF" border={C.cyan} size={46} />
        <Streak c={c} lag={1.0} layers={4} op={0.42}>
          {() => (
            <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
              <Glows />
              <path d={pathRev} fill="none" stroke={C.cyan} strokeWidth={12} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} filter="url(#glow)" />
              {pt ? <circle cx={pt.x} cy={pt.y} r={15} fill="#FFFFFF" filter="url(#glow)" /> : null}
              {/* Nodes: ULLS -> RETROVISOR -> ESCENA */}
              {[
                [210, "ULLS", C.cyan],
                [540, "MIRALL", C.violet],
                [870, "ESCENA", C.amber],
              ].map(([nx, lbl, col], idx) => (
                <g key={idx} transform={`translate(${nx} 1160)`}>
                  <circle r={42} fill="#0F172A" stroke={String(col)} strokeWidth={6} />
                  <text y={84} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={900} fill={String(col)}>{lbl}</text>
                </g>
              ))}
            </svg>
          )}
        </Streak>
      </MathScene>
      <Flash c={c} at={K.reves} dur={0.2} color={C.cyan} max={0.32} />
    </>
  );
};

const P8: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const r1 = prog(t, K.reversible, K.mirall + 0.15, easeOutCubic);
  const r2 = prog(t, K.mirall, K.reflexio + 0.5, easeOutCubic);
  const mirrorY = 1350;
  const hitX = 540;
  const incPath = `M 200 1050 L ${hitX} ${mirrorY}`;
  const refPath = `M ${hitX} ${mirrorY} L 880 1050`;
  const ev1 = evolvePath(r1, incPath);
  const ev2 = evolvePath(r2, refPath);
  const pt1 = getPointAtLength(incPath, getLength(incPath) * Math.max(0.01, r1));
  const pt2 = getPointAtLength(refPath, getLength(refPath) * Math.max(0.01, r2));
  return (
    <>
      <MathScene c={c} from={P.p8} to={P.p9} punch={[K.reversible, K.mirall, K.reflexio]} enter="cut" exit="cut">
        <HudVideo c={c} file="clip_trailer2_mirror.mp4" from={P.p8} to={P.p9} clipDurS={5.3} startFromS={1.15} objectPosition="22% 56%" label="LLEI DE REFLEXIÓ" y={425} h={330} accent={C.cyan} />
        <FormulaBox y={795} border={C.cyan} opacity={prog(t, K.reflexio - 0.25, K.reflexio + 0.25)}>
          <Tex tex="\theta_i = \theta_r" size={58} color={C.cyan} glow={C.cyan} />
        </FormulaBox>
        <Streak c={c} lag={1.0} layers={4} op={0.36}>
          {() => (
            <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
              <Glows />
              {/* Mirall pla */}
              <rect x={160} y={mirrorY} width={W - 320} height={22} rx={8} fill="#67E8F9" stroke="#FFFFFF" strokeWidth={3} />
              <text x={540} y={mirrorY + 58} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={800} fill="#94A3B8">RETROVISOR (MIRALL)</text>
              {/* Normal perpendicular */}
              <line x1={hitX} y1={985} x2={hitX} y2={mirrorY} stroke="#94A3B8" strokeWidth={4} strokeDasharray="10 8" />
              <text x={hitX + 16} y={1015} fontFamily={MONO} fontSize={26} fontWeight={800} fill="#94A3B8">Normal (N)</text>
              {/* Arcs d'angles θ_i i θ_r */}
              {r2 > 0.1 ? (
                <g opacity={clamp(r2 * 1.6)}>
                  <path d={`M ${hitX - 88} ${mirrorY - 78} A 118 118 0 0 1 ${hitX} ${mirrorY - 118}`} fill="none" stroke={C.cyan} strokeWidth={5} />
                  <path d={`M ${hitX} ${mirrorY - 118} A 118 118 0 0 1 ${hitX + 88} ${mirrorY - 78}`} fill="none" stroke={C.amber} strokeWidth={5} />
                  <text x={hitX - 74} y={mirrorY - 135} fontFamily={MONO} fontSize={34} fontWeight={900} fill={C.cyan}>θᵢ</text>
                  <text x={hitX + 46} y={mirrorY - 135} fontFamily={MONO} fontSize={34} fontWeight={900} fill={C.amber}>θᵣ</text>
                </g>
              ) : null}
              {/* Raig des de l'ull -> mirall */}
              <path d={incPath} fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round" strokeDasharray={ev1.strokeDasharray} strokeDashoffset={ev1.strokeDashoffset} filter="url(#glow)" />
              {r1 > 0.02 && r1 < 0.99 && pt1 ? <circle cx={pt1.x} cy={pt1.y} r={13} fill="#FFFFFF" filter="url(#glow)" /> : null}
              {/* Raig reflectit -> objecte */}
              {r2 > 0.01 ? (
                <path d={refPath} fill="none" stroke={C.amber} strokeWidth={10} strokeLinecap="round" strokeDasharray={ev2.strokeDasharray} strokeDashoffset={ev2.strokeDashoffset} filter="url(#glow)" />
              ) : null}
              {r2 > 0.02 && pt2 ? <circle cx={pt2.x} cy={pt2.y} r={13} fill={C.amber} filter="url(#glow)" /> : null}
              {/* Etiquetes ULL i OBJECTE */}
              <text x={200} y={1020} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={900} fill={C.cyan}>👁️ ULL</text>
              <text x={880} y={1020} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={900} fill={C.amber}>🚗 COTXE</text>
            </svg>
          )}
        </Streak>
        <Badge c={c} kind="cientific" from={P.p8 + 0.1} until={P.p9} expr={E([P.p8, "determined"], [K.reflexio, "proud"])} />
        <CabraExplica c={c} from={P.p8 + 0.25} until={P.p9} side="right" y={1735} scale={0.88} pointAt={{x: 540, y: 1220}}
          gestures={[{at: P.p8, g: "explain"}, {at: K.reflexio, g: "point"}]} expr={E([P.p8, "happy"], [K.reflexio, "smug"])} />
      </MathScene>
      <Flash c={c} at={K.reflexio} dur={0.2} color={C.cyan} max={0.3} />
    </>
  );
};

// ═════════════════ BLOC 3 · MIRALL CONVEX + OPTICA PAU + FRASE ═════════════════
const P9: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p9} to={P.p10} backdrop="street" mood="day" zoom={[1.0, 1.08]} punch={[K.convex, K.parquing]} enter="cut" exit="cut">
      {/* Primera meitat: retrovisor del cotxe */}
      <BgClip c={c} file="clip_car_mirror.mp4" from={P.p9} to={51.1} clipDurS={3.7} startFromS={1.0} clipEndS={2.8} darken={0.14} objectPosition="30% 52%" scale={1.18} />
      {/* Segona meitat: miralls convexos reals de pàrquing (net sense subtítols) */}
      <BgClip c={c} file="clip_real_parking_convex_mirror.mp4" from={51.0} to={P.p10} clipDurS={8.0} startFromS={0.0} clipEndS={7.4} darken={0.12} objectPosition="50% 50%" scale={1.12} />
      <PillTag c={c} at={K.convex} until={P.p10} y={485} text="MIRALL CONVEX" bg="rgba(7,9,14,0.86)" color={C.cyan} border={C.cyan} size={42} />
    </StoryScene>
  );
};

const P10: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const spreadP = prog(t, K.escampen - 0.15, K.visual + 0.5, easeOutCubic);
  const convexRays = [
    "M 340 1290 L 140 1070",
    "M 440 1255 L 330 1010",
    "M 540 1242 L 540 990",
    "M 640 1255 L 750 1010",
    "M 740 1290 L 940 1070",
  ];
  return (
    <MathScene c={c} from={P.p10} to={P.p11} punch={[K.escampen, K.visual, K.morts]} enter="cut" exit="cut">
      {/* Caixa superior: MIRALL PLA (camp estret + punts morts) */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        <rect x={80} y={440} width={W - 160} height={370} rx={26} fill="#0B1322" stroke="#334155" strokeWidth={3} />
        <text x={540} y={492} textAnchor="middle" fontFamily={MONO} fontSize={28} fontWeight={900} fill="#94A3B8">MIRALL PLA · CAMP ESTRET</text>
        {/* Zones de punt mort vermelles */}
        <polygon points="100,520 350,740 100,740" fill={RED} opacity={0.22} />
        <polygon points="980,520 730,740 980,740" fill={RED} opacity={0.22} />
        <text x={200} y={695} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={900} fill={RED}>PUNT MORT</text>
        <text x={880} y={695} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={900} fill={RED}>PUNT MORT</text>
        {/* Camp estret */}
        <polygon points="350,740 730,740 730,530 350,530" fill={C.cyan} opacity={0.14} />
        <line x1={350} y1={740} x2={730} y2={740} stroke="#CBD5E1" strokeWidth={12} strokeLinecap="round" />

        {/* Caixa inferior: MIRALL CONVEX (escampa raigs + obre el camp visual) */}
        <rect x={80} y={860} width={W - 160} height={580} rx={26} fill="#0B1626" stroke={C.cyan} strokeWidth={3.5} />
        <text x={540} y={918} textAnchor="middle" fontFamily={MONO} fontSize={30} fontWeight={900} fill={C.cyan}>MIRALL CONVEX · CAMP VISUAL AMPLI</text>
        {/* Con visual cian obert */}
        <polygon points="320,1300 130,1040 540,975 950,1040 760,1300" fill={C.cyan} opacity={0.16 * spreadP} />
        {/* Raigs divergents amb evolvePath */}
        {convexRays.map((d, i) => {
          const ev = evolvePath(spreadP, d);
          const pt = getPointAtLength(d, getLength(d) * Math.max(0.02, spreadP));
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={C.cyan} strokeWidth={8} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} filter="url(#glow)" />
              {spreadP > 0.15 && pt ? <Circle radius={10} fill={C.amber} style={{transform: `translate(${pt.x - 10}px, ${pt.y - 10}px)`}} /> : null}
            </g>
          );
        })}
        {/* Superfície corbada cap enfora */}
        <path d="M 300 1315 Q 540 1200 780 1315" fill="none" stroke="#FFFFFF" strokeWidth={16} strokeLinecap="round" filter="url(#glow)" />
      </svg>
      <PillTag c={c} at={K.morts - 0.35} until={P.p11} y={1520} text="✅ ELIMINA ELS PUNTS MORTS" bg={GREEN} color="#061A10" border="#FFFFFF" size={38} />
    </MathScene>
  );
};

const P11: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const rayP = prog(t, K.negativa - 0.2, K.virtual + 0.5, easeOutCubic);
  const axisY = 1230;
  const mirrorX = 560;
  const focusX = 760; // Focus virtual darrere el mirall (f < 0)
  const objX = 240;
  const objH = 190;
  const imgX = 648;
  const imgH = 84;
  // Raig 1: paral·lel a l'eix des de punta objecte -> mirall -> divergeix com si sortís de F
  const rPar = `M ${objX} ${axisY - objH} L ${mirrorX} ${axisY - objH} L 340 ${axisY - objH - 190}`;
  // Prolongació virtual discontínua cap a F
  const rVirt = `M ${mirrorX} ${axisY - objH} L ${focusX} ${axisY}`;
  // Raig 2: al vèrtex del mirall -> reflectit simètric + prolongació virtual
  const rVert = `M ${objX} ${axisY - objH} L ${mirrorX} ${axisY}`;
  const evPar = evolvePath(rayP, rPar);
  const evVert = evolvePath(rayP, rVert);
  return (
    <MathScene c={c} from={P.p11} to={P.p12} punch={[K.esferics, K.negativa, K.virtual, K.petita]} enter="cut" exit="cut">
      <FormulaBox y={435} border={C.cyan} opacity={prog(t, P.p11 + 0.1, K.esferics + 0.3)}>
        <Tex tex="\frac{1}{s'} + \frac{1}{s} = \frac{1}{f} \quad (f < 0)" size={44} color={C.cyan} glow={C.cyan} />
      </FormulaBox>
      <FormulaBox y={615} border={C.violet} opacity={prog(t, K.esferics + 0.8, K.negativa + 0.1)}>
        <Tex tex="m = -\frac{s'}{s} \in (0, 1)" size={44} color={C.amber} glow={C.amber} />
      </FormulaBox>
      {/* Diagrama òptic PAU de mirall convex */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        <rect x={76} y={820} width={W - 152} height={620} rx={28} fill="#0A1220" stroke="#334155" strokeWidth={3} />
        {/* Eix òptic */}
        <line x1={110} y1={axisY} x2={W - 110} y2={axisY} stroke="#64748B" strokeWidth={3} strokeDasharray="10 8" />
        {/* Mirall convex vertical corbat */}
        <path d={`M ${mirrorX + 34} ${axisY - 290} Q ${mirrorX - 30} ${axisY} ${mirrorX + 34} ${axisY + 290}`} fill="none" stroke="#E2E8F0" strokeWidth={13} strokeLinecap="round" filter="url(#glow)" />
        {/* Focus virtual F (f < 0) */}
        <circle cx={focusX} cy={axisY} r={11} fill={RED} filter="url(#glow)" />
        <text x={focusX} y={axisY + 46} textAnchor="middle" fontFamily={MONO} fontSize={30} fontWeight={900} fill={RED}>F (f &lt; 0)</text>
        {/* Objecte real (fletxa gran esquerra) */}
        <line x1={objX} y1={axisY} x2={objX} y2={axisY - objH} stroke={GREEN} strokeWidth={12} strokeLinecap="round" />
        <text x={objX} y={axisY + 46} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={900} fill={GREEN}>OBJECTE</text>
        {/* Raigs reals */}
        <path d={rPar} fill="none" stroke={C.cyan} strokeWidth={6} strokeDasharray={evPar.strokeDasharray} strokeDashoffset={evPar.strokeDashoffset} />
        <path d={rVert} fill="none" stroke={C.violet} strokeWidth={5} strokeDasharray={evVert.strokeDasharray} strokeDashoffset={evVert.strokeDashoffset} />
        {/* Prolongacions virtuals i imatge virtual dreta més petita */}
        {rayP > 0.35 ? (
          <g opacity={clamp((rayP - 0.35) * 2)}>
            <path d={rVirt} fill="none" stroke={C.cyan} strokeWidth={4} strokeDasharray="8 8" opacity={0.75} />
            <line x1={imgX} y1={axisY} x2={imgX} y2={axisY - imgH} stroke={C.amber} strokeWidth={11} strokeLinecap="round" filter="url(#glow)" />
            <text x={imgX} y={axisY - imgH - 22} textAnchor="middle" fontFamily={MONO} fontSize={24} fontWeight={900} fill={C.amber}>IMATGE</text>
          </g>
        ) : null}
      </svg>
      <PillTag c={c} at={K.virtual - 0.15} until={P.p12} y={1520} text="VIRTUAL · DRETA · MÉS PETITA" bg={C.amber} color="#171005" border="#FFFFFF" size={38} />
      <Badge c={c} kind="cientific" ring={C.violet} from={P.p11 + 0.1} until={P.p12} expr={E([P.p11, "determined"], [K.petita, "surprised"])} />
      <CabraExplica c={c} from={P.p11 + 0.25} until={P.p12} side="right" y={1735} scale={0.88} pointAt={{x: imgX, y: axisY - 40}}
        gestures={[{at: P.p11, g: "point"}, {at: K.petita, g: "thumbsUp"}]} expr={E([P.p11, "surprised"], [K.petita, "proud"])} />
    </MathScene>
  );
};

const P12: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const shrinkP = prog(t, K.petit - 0.3, K.enfora + 0.3, easeInOutCubic);
  const carScale = lerp(1.0, 0.48, shrinkP);
  return (
    <MathScene c={c} from={P.p12} to={P.p13} punch={[K.petit, K.enfora]} enter="cut" exit="cut">
      <HudVideo c={c} file="gameplay_fp_car_interior.mp4" from={P.p12} to={P.p13} clipDurS={6.5} startFromS={0.2} clipEndS={2.5} objectPosition="66% 45%" label="PERCEPCIÓ DEL CERVELL" y={425} h={340} accent={C.amber} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        <rect x={80} y={840} width={W - 160} height={540} rx={28} fill="#0B1322" stroke={C.amber} strokeWidth={3.5} />
        <text x={540} y={910} textAnchor="middle" fontFamily={MONO} fontSize={30} fontWeight={900} fill={C.cyan}>IMATGE MÉS PETITA ⇒ SEMBLA MÉS LLUNY</text>
        {/* Marc de retrovisor amb cotxe encongint-se */}
        <rect x={220} y={965} width={640} height={310} rx={44} fill="#142238" stroke="#E2E8F0" strokeWidth={8} />
        <g transform={`translate(540 1175) scale(${carScale})`}>
          <rect x={-160} y={-90} width={320} height={115} rx={26} fill={RED} stroke="#FFFFFF" strokeWidth={6} />
          <path d="M -110 -90 L -75 -165 L 75 -165 L 110 -90 Z" fill="#93C5FD" stroke="#FFFFFF" strokeWidth={6} />
          <circle cx={-105} cy={-25} r={24} fill="#FFE08A" />
          <circle cx={105} cy={-25} r={24} fill="#FFE08A" />
        </g>
        <text x={540} y={1340} textAnchor="middle" fontFamily={MONO} fontSize={32} fontWeight={900} fill={C.amber}>
          {shrinkP > 0.5 ? "🧠 CERVELL: «ESTÀ MÉS ENFORA»" : "MIDA REAL DEL COTXE"}
        </text>
      </svg>
    </MathScene>
  );
};

const P13: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const z = lerp(1.02, 1.14, prog(t, P.p13, P.p14, easeOutCubic));
  return (
    <>
      <StoryScene c={c} from={P.p13} to={P.p14} backdrop="city-night" mood="night" zoom={[1.0, 1.03]} punch={[K.famosa, K.prop]} enter="cut" exit="cut">
        {/* Fons ambient difuminat de la mateixa imatge */}
        <AbsoluteFill style={{overflow: "hidden"}}>
          <Img
            src={staticFile("media/gta6/mirror_closer_than_appear.jpg")}
            style={{width: W, height: H, objectFit: "cover", filter: "blur(26px) brightness(0.45)", transform: "scale(1.15)"}}
          />
        </AbsoluteFill>
        {/* Imatge nítida del retrovisor amb la frase real i el logo GTA VI sense retallar */}
        <AbsoluteFill style={{display: "flex", alignItems: "center", justifyContent: "center"}}>
          <div style={{
            width: W - 48, borderRadius: 28, overflow: "hidden",
            border: `4px solid ${C.amber}`, boxShadow: "0 24px 70px rgba(0,0,0,0.72)",
            transform: `scale(${z})`,
          }}>
            <Img
              src={staticFile("media/gta6/mirror_closer_than_appear.jpg")}
              style={{width: "100%", height: "auto", display: "block"}}
            />
          </div>
        </AbsoluteFill>
      </StoryScene>
      <Flash c={c} at={K.prop} dur={0.2} color={C.amber} max={0.28} />
    </>
  );
};

// ═════════════════ BLOC 4 · CLIFFHANGER PART 3 + CTA + BUCLE ═════════════════
const P14: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p14} to={P.p15} backdrop="city-night" mood="night" zoom={[1.0, 1.07]} punch={[K.batxillerat, K.cabell]} enter="cut" exit="cut">
      {/* 3 clips reals nets del cabell de GTA 6 */}
      <BgClip c={c} file="clip_hair_rooftop_flip.mp4" from={P.p14} to={80.3} clipDurS={3.2} startFromS={1.05} clipEndS={3.1} darken={0.12} objectPosition="50% 42%" scale={1.12} />
      <BgClip c={c} file="clip_hair_convertible_wind.mp4" from={80.2} to={82.05} clipDurS={2.2} startFromS={0.0} clipEndS={2.15} darken={0.12} objectPosition="36% 45%" scale={1.14} />
      <BgClip c={c} file="gameplay_hair_salon_lucia.mp4" from={81.95} to={P.p15} clipDurS={17.0} startFromS={0.6} clipEndS={3.4} darken={0.12} objectPosition="50% 30%" scale={1.24} transformOrigin="50% 30%" />
      <PillTag c={c} at={K.cabell - 0.2} until={P.p15} y={485} text="PART 3 · FÍSICA DEL CABELL" bg="rgba(7,9,14,0.86)" color={C.cyan} border={C.violet} size={38} />
    </StoryScene>
  );
};

const P15: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p15} to={P.p16} backdrop="city-night" mood="warm" zoom={[1.02, 1.1]} punch={[K.part3, K.segueix]} enter="cut" exit="cut">
      <BgClip c={c} file="clip_vice_night_cars.mp4" from={P.p15} to={P.p16} clipDurS={2.4} opacity={0.42} darken={0.35} />
      <PillTag c={c} at={K.part3 - 0.2} until={P.p16} y={530} text="PRÒXIMAMENT · PART 3" bg={C.violet} color="#FFFFFF" border={C.cyan} size={46} rot={-2} />
      <Character c={c} kind="estudiant" framing="bust" x={250} y={1180} scale={1.06} state="point" speaking
        lookAt={{x: 620, y: 1420}} expr={E([P.p15, "happy"], [K.segueix, "wink"])} reacts={[K.part3, K.segueix]} />
      <Prop c={c} kind="consola" x={830} y={1320} scale={0.68} value={0.2} />
      <CabraExplica c={c} from={P.p15 + 0.08} until={P.p16} side="right" y={1740} scale={0.95} pointAt={{x: 540, y: 1420}}
        gestures={[{at: P.p15, g: "celebrate"}, {at: K.part3, g: "thumbsUp"}, {at: K.segueix, g: "point"}]}
        expr={E([P.p15, "happy"], [K.segueix, "wink"])} />
      <FollowCTA c={c} likeTime={K.part3} followTime={K.segueix} label="SEGUEIX-ME" y={1420} />
    </StoryScene>
  );
};

const P16: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p16} to={P.end} backdrop="city-night" mood="night" zoom={[1.04, 1.14]} punch={[K.cotxe, K.perque]} enter="cut" exit="cut">
      <FocusClip c={c} file="clip_trailer2_mirror.mp4" from={P.p16} to={P.end} clipDurS={5.3} startFromS={1.1} fx={0.39} fy={0.48} zoom={1.08} darken={0.14} />
    </StoryScene>
  );
};

export const ReelGTA6MirallsPart2: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles = true, sfxGain = 1.65}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  const {t} = c;
  const q = K.perque + 0.25;
  const through = prog(t, q, q + 0.52, easeInCubic);
  const lp = prog(t, q + 0.22, q + 0.78, easeOutCubic);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={false} sfxGain={sfxGain} duck>
      <P1 c={c} /><P2 c={c} /><P3 c={c} /><P4 c={c} /><P5 c={c} /><P6 c={c} /><P7 c={c} /><P8 c={c} />
      <P9 c={c} /><P10 c={c} /><P11 c={c} /><P12 c={c} /><P13 c={c} /><P14 c={c} /><P15 c={c} />
      <AbsoluteFill style={{transform: `scale(${1 + 3.8 * through})`, transformOrigin: "540px 960px", opacity: 1 - prog(t, q + 0.18, q + 0.45)}}>
        <P16 c={c} />
      </AbsoluteFill>
      {/* Bucle perfecte: zoom-through + flash cap al fotograma 0 (P1 congelat a t=0) */}
      <Flash c={c} at={q + 0.18} dur={0.34} />
      {t >= q + 0.22 ? (
        <AbsoluteFill style={{opacity: prog(t, q + 0.22, q + 0.48), transform: lp < 1 ? `scale(${lerp(0.65, 1, lp)})` : undefined}}>
          <P1 c={{...c, t: 0, frame: 0}} />
        </AbsoluteFill>
      ) : null}
      {showSubtitles && c.frame > 0 ? <Captions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
