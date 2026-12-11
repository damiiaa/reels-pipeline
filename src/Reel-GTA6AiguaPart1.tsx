/**
 * Reel-GTA6AiguaPart1: L'aigua del GTA 6 (Everglades i Vice Beach) explicada amb Física de Selectivitat:
 * funció harmònica, superposició/interferència (constructiva 2A i destructiva 0), velocitat en aigua
 * poc fonda v = sqrt(g·h) i refracció (Llei de Snell).
 * Estètica v2: escenes story a pantalla completa combinades amb clips reals de GTA 6 (9:16 cover)
 * + simulacions tècniques neó (`MathScene`) amb `@remotion/paths`, `@remotion/shapes`,
 * `@remotion/motion-blur`, `Tex`/`FormulaBox` (KaTeX) i `Odometer`.
 * Bucle perfecte cap al fotograma 0 ("Tothom al·lucina amb l'aigua del GTA 6...").
 */
import React, {useMemo} from "react";
import {AbsoluteFill, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import {Circle, Triangle} from "@remotion/shapes";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, easeOutCubic, easeInCubic, easeInOutCubic,
  Glows, Character, CabraExplica, FollowCTA, Prop, StoryScene, MathScene, Captions, Flash,
  ReelStageV2, Odometer, Tex, FormulaBox, STORY_FONT,
  type Ctx, type Sfx, type ExprKey, type Expression, type CharacterKind, type BodyState,
} from "./lib/reelKit";

// ───────────── claus temporals (derivades de src/generated/timing.json) ─────────────
const KEY_SPEC = {
  aigua: ["aigua", 0.76, 1.0],
  secret: ["secret", 2.1, 2.5],
  selectivitat: ["selectivitat", 5.78, 6.2],
  aerolliscador: ["aerolliscador", 8.79, 9.3],
  rastre: ["rastre", 9.79, 10.1],
  gegants: ["gegants", 12.49, 12.9],
  platja: ["platja", 14.21, 14.6],
  falla: ["falla", 18.04, 18.4],
  final: ["final", 19.62, 19.9],
  plana: ["plana", 22.04, 22.4],
  baixava: ["baixava", 23.38, 23.7],
  gota: ["gota", 25.42, 25.7],
  cremaria: ["cremaria", 26.16, 26.6],
  harmonica: ["harmonica", 30.04, 30.5],
  superposicio: ["superposicio", 35.54, 36.1],
  coincideixen: ["coincideixen", 38.38, 38.9],
  constructiva: ["constructiva", 42.16, 42.7],
  vall: ["vall", 46.26, 46.6],
  destructiva: ["destructiva", 51.46, 52.0],
  tercer: ["tercer", 52.96, 53.3],
  perpendiculars: ["perpendiculars", 55.92, 56.5],
  refraccio: ["refraccio", 59.72, 60.2],
  profunditat: ["profunditat", 65.06, 65.6],
  snell: ["snell", 69.79, 70.2],
  pivotar: ["pivotar", 76.06, 76.5],
  retrovisors: ["retrovisors", 83.1, 83.6],
  exploti: ["exploti", 86.66, 87.1],
  part2: ["2", 88.82, 89.1],
  segueix: ["segueix-me", 89.26, 89.7],
  fisica: ["fisica", 91.1, 91.5],
  motiu: ["motiu", 91.9, 92.3],
} as const;

const KEYWORDS = new Set([
  "aigua", "GTA", "6", "secret", "Física", "Selectivitat", "aerolliscador", "rastre",
  "gegants", "platja", "cara", "falla", "examen", "plana", "gota", "cremaria", "consola",
  "harmònica", "sinus", "amplitud", "superposició", "fase", "constructiva", "vall", "zero",
  "destructiva", "perpendiculars", "refracció", "velocitat", "profunditat", "frena",
  "Snell", "angle", "pivotar", "retrovisors", "exploti", "2", "Segueix-me", "motiu",
]);

type Keys = Record<keyof typeof KEY_SPEC & string, number>;
type Cx = Ctx<Keys>;

/** Tall d'escenes (mateix tall que src/generated/timing.json). */
const P = {
  p1: 0, p2: 6.57, p3: 10.9, p4: 16.34, p5: 20.01, p6: 23.71, p7: 27.29, p8: 37.41,
  p9: 44.49, p10: 52.25, p11: 59.21, p12: 68.75, p13: 78.39, p14: 87.37, p15: 90.67, end: 94.6,
} as const;

const buildSfx = (K: Keys): Sfx[] => [
  // Bloc 1: Hook + 3 detalls + pregunta trampa
  {file: "whoosh", at: K.aigua, vol: 0.8},
  {file: "impact", at: K.secret, vol: 0.92},
  {file: "alert", at: K.selectivitat, vol: 0.86},
  {file: "whoosh", at: K.aerolliscador, vol: 0.85},
  {file: "pop", at: K.rastre, vol: 0.88},
  {file: "impact", at: K.gegants, vol: 0.95},
  {file: "swipe", at: K.platja, vol: 0.85},
  {file: "alert", at: K.falla, vol: 0.88},
  {file: "click", at: K.final, vol: 0.82},
  // Bloc 2: Jocs antics vs 10^9 gotes
  {file: "pop", at: K.plana, vol: 0.82},
  {file: "click", at: K.baixava, vol: 0.78},
  {file: "click", at: K.gota, vol: 0.88},
  {file: "alert", at: K.cremaria, vol: 0.92},
  // Bloc 3: Funció harmònica + Superposició + Interferències
  {file: "whoosh", at: K.harmonica, vol: 0.85},
  {file: "pop", at: K.superposicio, vol: 0.9},
  {file: "whoosh", at: K.coincideixen, vol: 0.85},
  {file: "impact", at: K.constructiva, vol: 0.95},
  {file: "swipe", at: K.vall, vol: 0.84},
  {file: "pop", at: K.destructiva, vol: 0.9},
  // Bloc 4: Platja + Refracció + Llei de Snell
  {file: "pop", at: K.tercer, vol: 0.86},
  {file: "whoosh", at: K.perpendiculars, vol: 0.86},
  {file: "impact", at: K.refraccio, vol: 0.92},
  {file: "click", at: K.profunditat, vol: 0.88},
  {file: "pop", at: K.snell, vol: 0.92},
  {file: "whoosh", at: K.pivotar, vol: 0.88},
  // Bloc 5: Cliffhanger Part 2 + CTA + Bucle
  {file: "whoosh", at: K.retrovisors, vol: 0.86},
  {file: "alert", at: K.exploti, vol: 0.92},
  {file: "pop", at: K.part2, vol: 0.9},
  {file: "click", at: K.segueix, vol: 0.95, rate: 1.15},
  {file: "whoosh", at: K.fisica, vol: 0.86},
  {file: "impact", at: K.motiu, vol: 0.9},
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

/**
 * Vídeo real de GTA 6 a pantalla completa (9:16 objectFit: "cover") dins Sequence + Loop segur.
 * Permet `objectPosition`, `scale`, `transformOrigin` i `clipEndS` per enquadrar exactament
 * l'aigua, el rastre en V, la platja o el retrovisor sense tallar el que importa.
 */
const BgClip: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number; opacity?: number;
  startFromS?: number; clipEndS?: number; darken?: number; scale?: number;
  objectPosition?: string; transformOrigin?: string;
}> = ({
  c, file, from, to, clipDurS, opacity = 1, startFromS = 0, clipEndS,
  darken = 0.2, scale = 1.04, objectPosition = "50% 50%", transformOrigin = "50% 50%",
}) => {
  const vis = win(c.t, from, to, 0.12, 0.14);
  if (vis <= 0.005) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.2) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(15, Math.floor((effectiveEnd - startFromS - 0.12) * c.fps));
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

/** Finestra HUD emmarcada per mostrar gameplay real dins d'una `MathScene`. */
const HudVideo: React.FC<{
  c: Cx; file: string; from: number; to: number; clipDurS: number; label: string;
  startFromS?: number; clipEndS?: number; y?: number; h?: number; accent?: string;
}> = ({c, file, from, to, clipDurS, label, startFromS = 0, clipEndS, y = 430, h = 390, accent = C.cyan}) => {
  const vis = win(c.t, from, to, 0.18, 0.18);
  if (vis <= 0.01) return null;
  const fromF = Math.max(0, Math.round(from * c.fps));
  const durF = Math.max(1, Math.round((to - from + 0.2) * c.fps));
  const effectiveEnd = clipEndS !== undefined ? Math.min(clipDurS, clipEndS) : clipDurS;
  const loopF = Math.max(15, Math.floor((effectiveEnd - startFromS - 0.12) * c.fps));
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
            style={{width: "100%", height: "100%", objectFit: "cover"}}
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

/** Etiqueta / targeta potent estil v2. */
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

/** Insígnia circular de personatge a la cantonada de les `MathScene`. */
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

/** Genera un path SVG sinusoïdal exacte entre x0 i x1. */
const sinePath = (x0: number, x1: number, cy: number, amp: number, cycles: number, phase: number, steps = 90): string => {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = lerp(x0, x1, u);
    const y = cy - Math.sin(u * Math.PI * 2 * cycles - phase) * amp;
    d += `${i === 0 ? "M" : " L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
};

// ═════════════════ BLOC 1 · HOOK + 3 DETALLS + TRAMPA PAU ═════════════════
const P1: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const showExam = t >= K.selectivitat - 0.15;
  const examP = prog(t, K.selectivitat - 0.1, K.selectivitat + 0.35, easeOutCubic);
  return (
    <>
      <StoryScene c={c} from={P.p1} to={P.p2} backdrop="room-night" mood="night" zoom={[1.0, 1.07]} punch={[K.aigua, K.secret, K.selectivitat]} enter="cut" exit="cut">
        {/* Clips reals de GTA 6 nets a pantalla completa 9:16 (sense personatges ni rètols tapant) */}
        <BgClip c={c} file="clip_boats_waves.mp4" from={P.p1} to={2.45} clipDurS={3.2} startFromS={0.9} darken={0.14} scale={1.15} transformOrigin="50% 78%" />
        <BgClip c={c} file="gameplay_boat_waves.mp4" from={2.35} to={P.p2} clipDurS={7.01} startFromS={1.8} darken={0.14} scale={1.25} transformOrigin="50% 85%" />
        {/* Full d'examen PAU entrant només a "Selectivitat" (sense personatge blau) */}
        {showExam ? (
          <Prop c={c} kind="examen" x={540} y={1450 - examP * 120} scale={1.22} label="SELECTIVITAT" from={K.selectivitat - 0.1} />
        ) : null}
        <PillTag c={c} at={K.selectivitat} until={P.p2} y={760} text="EXERCICI DE SELECTIVITAT" bg={RED} color="#FFFFFF" border="#FFE08A" size={42} rot={2} />
      </StoryScene>
      <Flash c={c} at={K.secret} dur={0.16} color={C.cyan} max={0.22} />
      <Flash c={c} at={K.selectivitat} dur={0.22} color={RED} max={0.34} />
    </>
  );
};

const P2: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p2} to={P.p3} backdrop="everglades" mood="warm" zoom={[1.0, 1.08]} punch={[K.aerolliscador, K.rastre]} enter="cut" exit="cut">
      {/* Retall cap avall (transformOrigin baix + scale) per veure menys cel i molt més rastre en V sobre l'aigua */}
      <BgClip c={c} file="gameplay_airboat_swamp.mp4" from={P.p2} to={8.65} clipDurS={6.01} startFromS={0.2} darken={0.12} scale={1.42} transformOrigin="50% 94%" />
      <BgClip c={c} file="gameplay_airboat_vwake.mp4" from={8.55} to={P.p3} clipDurS={7.01} startFromS={3.6} darken={0.12} scale={1.45} transformOrigin="50% 92%" />
    </StoryScene>
  );
};

const P3: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const onBeach = t >= K.platja - 0.25;
  const arrowP = prog(t, K.platja - 0.1, K.platja + 1.0, easeOutCubic);
  const arrows = [250, 540, 830];
  return (
    <>
      <StoryScene c={c} from={P.p3} to={P.p4} backdrop="beach" mood="day" zoom={[1.0, 1.08]} punch={[K.gegants, K.platja]} enter="cut" exit="cut">
        {/* Primera meitat: onades gegants (llanxa saltant onada enorme a clip_boats_waves.mp4) */}
        <BgClip c={c} file="clip_boats_waves.mp4" from={P.p3} to={K.platja - 0.2} clipDurS={3.2} startFromS={0.95} darken={0.12} scale={1.26} transformOrigin="50% 80%" />
        {/* Segona meitat: avançat a startFromS=2.85 on es veuen les onades arribant de cara a la platja (sense socorrista) */}
        <BgClip c={c} file="gameplay_beach_shore.mp4" from={K.platja - 0.3} to={P.p4} clipDurS={6.0} startFromS={2.85} darken={0.14} scale={1.32} transformOrigin="50% 84%" />
        {onBeach ? (
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            <Glows />
            {arrows.map((ax, i) => {
              const path = `M ${ax} 760 L ${ax} 1140`;
              const ev = evolvePath(clamp(arrowP * 1.2 - i * 0.12), path);
              const pt = getPointAtLength(path, getLength(path) * clamp(arrowP * 1.2 - i * 0.12));
              return (
                <g key={i} opacity={0.85}>
                  <path d={path} fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} filter="url(#glow)" />
                  {arrowP > 0.2 && pt ? (
                    <g transform={`translate(${pt.x - 20} ${pt.y - 10}) rotate(180 20 20)`}>
                      <Triangle length={40} direction="up" fill={C.cyan} />
                    </g>
                  ) : null}
                </g>
              );
            })}
          </svg>
        ) : null}
      </StoryScene>
      <Flash c={c} at={K.gegants} dur={0.18} color={C.amber} max={0.32} />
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
      <PillTag c={c} at={K.falla} until={P.p5} y={540} text="⚠️ PREGUNTA TRAMPA DE PLATJA" bg={C.amber} color="#171005" border="#FFFFFF" size={40} rot={-2} />
      <PillTag c={c} at={K.final - 0.1} until={P.p5} y={1680} text="HO VEIEM AL FINAL ↓" bg="rgba(7,9,14,0.9)" color={C.cyan} border={C.cyan} size={38} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 2 · JOCS ANTICS VS CONSOLA CREMANT ═════════════════
const P5: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  return (
    <StoryScene c={c} from={P.p5} to={P.p6} backdrop="room-night" mood="cold" zoom={[1.0, 1.06]} punch={[K.plana, K.baixava]} enter="cut" exit="cut">
      {/* Retallat just quan entren a l'aigua i es veu la textura plana dels jocs antics (sense malla verda ni personatge) */}
      <BgClip c={c} file="clip_old_gta_vice_city_2002_water.mp4" from={P.p5} to={21.92} clipDurS={9.0} startFromS={4.15} darken={0.14} scale={1.18} transformOrigin="50% 72%" />
      <BgClip c={c} file="clip_old_gta_san_andreas_2004_water.mp4" from={21.82} to={P.p6} clipDurS={8.0} startFromS={4.65} darken={0.14} scale={1.18} transformOrigin="50% 65%" />
      <PillTag c={c} at={P.p5 + 0.08} until={P.p6} y={480} text={t < 21.87 ? "GTA VICE CITY (2002)" : "GTA SAN ANDREAS (2004)"} bg="rgba(7,9,14,0.84)" color={GREEN} border={GREEN} size={36} />
    </StoryScene>
  );
};

const P6: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const hot = t >= K.cremaria - 0.1;
  const countP = prog(t, P.p6 + 0.15, K.cremaria + 0.3, easeInCubic);
  const drops = Math.round(lerp(1200, 1000000000, countP));
  return (
    <>
      <MathScene c={c} from={P.p6} to={P.p7} punch={[K.gota, K.cremaria]} enter="cut" exit="cut">
        {/* Partícules d'aigua caòtiques */}
        <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
          <Glows />
          {Array.from({length: 56}, (_, i) => {
            const ang = i * 2.399 + t * (2.5 + (i % 4) * 0.7);
            const rad = 70 + ((i * 37 + t * 240) % 390);
            const px = 540 + Math.cos(ang) * rad;
            const py = 740 + Math.sin(ang) * rad * 0.62;
            return <circle key={i} cx={px} cy={py} r={5 + (i % 4) * 2} fill={hot ? RED : C.cyan} opacity={0.72} />;
          })}
        </svg>
        {/* Comptador Odometer 10^9 gotes/s */}
        <div style={{position: "absolute", top: 470, left: 0, width: W, display: "flex", flexDirection: "column", alignItems: "center"}}>
          <div style={{fontFamily: MONO, fontSize: 30, fontWeight: 800, color: hot ? RED : C.cyan, letterSpacing: 3}}>PARTÍCULES A SIMULAR</div>
          <div style={{display: "flex", alignItems: "baseline", gap: 14}}>
            <Odometer c={c} start={P.p6 + 0.15} from={1200} value={drops} size={76} color={hot ? RED : "#FFFFFF"} />
            <span style={{fontFamily: MONO, fontSize: 42, fontWeight: 800, color: hot ? RED : C.cyan}}>gotes/s</span>
          </div>
        </div>
        {/* Consola cremant-se */}
        <Prop c={c} kind="consola" x={540} y={1560} scale={1.08} variant={hot ? "overheat" : undefined} value={hot ? 1 : 0.3} />
        {hot ? (
          <>
            <Prop c={c} kind="fire" x={450} y={1280} scale={0.78} value={1} />
            <Prop c={c} kind="fire" x={630} y={1310} scale={0.72} value={0.9} />
            <PillTag c={c} at={K.cremaria} until={P.p7} y={960} text="🔥 GPU AL 100% · CREMADA!" bg={RED} color="#FFFFFF" border="#FFE08A" size={44} rot={-2} />
          </>
        ) : null}
        <Badge c={c} kind="estudiant" ring={hot ? RED : C.cyan} from={P.p6 + 0.1} until={P.p7} expr={E([P.p6, "shocked"], [K.cremaria, "scared"])} />
      </MathScene>
      <Flash c={c} at={K.cremaria} dur={0.24} color={RED} max={0.42} />
    </>
  );
};

// ═════════════════ BLOC 3 · FUNCIÓ HARMÒNICA + INTERFERÈNCIES ═════════════════
const P7: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const drawP = prog(t, K.harmonica - 0.3, K.harmonica + 1.3, easeOutCubic);
  const supP = prog(t, K.superposicio - 0.2, K.superposicio + 0.9, easeOutCubic);
  const cy = 1120;
  const x0 = 96;
  const x1 = W - 96;
  const phase = t * 4.4;
  const path1 = sinePath(x0, x1, cy, 115, 2.2, phase);
  const path2 = sinePath(x0, x1, cy, 78, 3.1, -phase * 0.85);
  const ev1 = evolvePath(drawP, path1);
  const ev2 = evolvePath(supP, path2);
  const pt1 = getPointAtLength(path1, getLength(path1) * Math.max(0.01, drawP));
  return (
    <MathScene c={c} from={P.p7} to={P.p8} punch={[K.harmonica, K.superposicio]} enter="cut" exit="cut">
      <HudVideo c={c} file="gameplay_boat_topdown_wake.mp4" from={P.p7} to={P.p8} clipDurS={6.01} label="GTA 6 · SUPERPOSICIÓ EN TEMPS REAL" y={425} h={350} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        {/* Eixos */}
        <line x1={x0} y1={cy} x2={x1} y2={cy} stroke="#475569" strokeWidth={3} strokeDasharray="10 8" />
        {/* Cota d'amplitud +A / -A */}
        <line x1={135} y1={cy - 115} x2={135} y2={cy} stroke={C.amber} strokeWidth={4} />
        <text x={152} y={cy - 54} fontFamily={MONO} fontSize={32} fontWeight={800} fill={C.amber}>+A</text>
        <text x={152} y={cy + 88} fontFamily={MONO} fontSize={32} fontWeight={800} fill="#94A3B8">-A</text>
        {/* Ona harmònica 1 */}
        <path d={path1} fill="none" stroke={C.cyan} strokeWidth={9} strokeLinecap="round" strokeDasharray={ev1.strokeDasharray} strokeDashoffset={ev1.strokeDashoffset} filter="url(#glow)" />
        {drawP > 0.05 && pt1 ? <circle cx={pt1.x} cy={pt1.y} r={12} fill="#FFFFFF" filter="url(#glow)" /> : null}
        {/* Ona 2 a "superposició" */}
        {supP > 0.02 ? (
          <path d={path2} fill="none" stroke={C.violet} strokeWidth={7} strokeLinecap="round" strokeDasharray={ev2.strokeDasharray} strokeDashoffset={ev2.strokeDashoffset} opacity={0.85} />
        ) : null}
      </svg>
      <FormulaBox y={825} border={C.cyan} opacity={prog(t, K.harmonica - 0.25, K.harmonica + 0.25)}>
        <Tex tex="y(x,t) = A\sin(\omega t - kx)" size={44} color={C.cyan} glow={C.cyan} />
      </FormulaBox>
      <FormulaBox y={1315} border={C.violet} opacity={prog(t, K.superposicio - 0.15, K.superposicio + 0.35)}>
        <Tex tex="y_{\text{total}} = y_1 + y_2" size={46} color={C.amber} glow={C.amber} />
      </FormulaBox>
      <Badge c={c} kind="cientific" from={P.p7 + 0.1} until={P.p8} expr={E([P.p7, "determined"], [K.superposicio, "proud"])} />
      <CabraExplica c={c} from={P.p7 + 0.25} until={P.p8} side="right" y={1735} scale={0.88} pointAt={{x: 540, y: 1120}}
        gestures={[{at: P.p7, g: "explain"}, {at: K.superposicio, g: "point"}]} expr={E([P.p7, "happy"], [K.superposicio, "smug"])} />
    </MathScene>
  );
};

const P8: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const merge = prog(t, K.coincideixen - 0.2, K.constructiva + 0.15, easeInOutCubic);
  const cy = 1140;
  const x0 = 96;
  const x1 = W - 96;
  const ph = t * 4.0;
  const shift = lerp(1.9, 0, merge);
  const p1 = sinePath(x0, x1, cy, 85, 2, ph + shift);
  const p2 = sinePath(x0, x1, cy, 85, 2, ph - shift);
  // Suma exacta
  let pSum = "";
  for (let i = 0; i <= 90; i++) {
    const u = i / 90;
    const x = lerp(x0, x1, u);
    const y1 = Math.sin(u * Math.PI * 4 - (ph + shift)) * 85;
    const y2 = Math.sin(u * Math.PI * 4 - (ph - shift)) * 85;
    const y = cy - (y1 + y2);
    pSum += `${i === 0 ? "M" : " L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  const evSum = evolvePath(prog(t, K.coincideixen, K.constructiva + 0.25, easeOutCubic), pSum);
  return (
    <>
      <MathScene c={c} from={P.p8} to={P.p9} punch={[K.coincideixen, K.constructiva]} enter="cut" exit="cut">
        <HudVideo c={c} file="gameplay_boat_waves.mp4" from={P.p8} to={P.p9} clipDurS={7.01} label="EN FASE · ONADA GEGANT" y={425} h={350} accent={C.amber} />
        <Streak c={c} lag={1.0} layers={4} op={0.35}>
          {() => (
            <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
              <Glows />
              <line x1={x0} y1={cy} x2={x1} y2={cy} stroke="#475569" strokeWidth={3} strokeDasharray="10 8" />
              <path d={p1} fill="none" stroke={C.cyan} strokeWidth={5} opacity={0.65} />
              <path d={p2} fill="none" stroke={C.violet} strokeWidth={5} opacity={0.65} />
              <path d={pSum} fill="none" stroke={C.amber} strokeWidth={12} strokeLinecap="round" strokeDasharray={evSum.strokeDasharray} strokeDashoffset={evSum.strokeDashoffset} filter="url(#glow)" />
            </svg>
          )}
        </Streak>
        <FormulaBox y={825} border={C.amber} opacity={prog(t, K.coincideixen - 0.1, K.coincideixen + 0.3)}>
          <Tex tex="A + A = 2A" size={56} color={C.amber} glow={C.amber} />
        </FormulaBox>
        <PillTag c={c} at={K.constructiva - 0.1} until={P.p9} y={1420} text="INTERFERÈNCIA CONSTRUCTIVA" bg={C.amber} color="#171005" border="#FFFFFF" size={40} />
        <Badge c={c} kind="cientific" ring={C.amber} from={P.p8 + 0.1} until={P.p9} expr={E([P.p8, "surprised"], [K.constructiva, "happy"])} />
      </MathScene>
      <Flash c={c} at={K.constructiva} dur={0.22} color={C.amber} max={0.38} />
    </>
  );
};

const P9: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const cancel = prog(t, K.vall - 0.1, K.destructiva - 0.35, easeInOutCubic);
  const cy = 1140;
  const x0 = 96;
  const x1 = W - 96;
  const ph = t * 3.8;
  const opp = lerp(1.1, Math.PI, cancel);
  const p1 = sinePath(x0, x1, cy, 92, 2, ph);
  const p2 = sinePath(x0, x1, cy, 92, 2, ph + opp);
  let pSum = "";
  for (let i = 0; i <= 90; i++) {
    const u = i / 90;
    const x = lerp(x0, x1, u);
    const y1 = Math.sin(u * Math.PI * 4 - ph) * 92;
    const y2 = Math.sin(u * Math.PI * 4 - (ph + opp)) * 92;
    pSum += `${i === 0 ? "M" : " L"} ${x.toFixed(1)} ${(cy - (y1 + y2)).toFixed(1)}`;
  }
  return (
    <MathScene c={c} from={P.p9} to={P.p10} punch={[K.vall, K.destructiva]} enter="cut" exit="cut">
      <HudVideo c={c} file="gameplay_boat_topdown_wake.mp4" from={P.p9} to={P.p10} clipDurS={6.01} label="OPOSICIÓ DE FASE · AIGUA PLANA" y={425} h={350} accent={C.violet} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        <line x1={x0} y1={cy} x2={x1} y2={cy} stroke="#334155" strokeWidth={3} strokeDasharray="10 8" />
        <path d={p1} fill="none" stroke={C.cyan} strokeWidth={5} opacity={0.55} />
        <path d={p2} fill="none" stroke={C.violet} strokeWidth={5} opacity={0.55} />
        <path d={pSum} fill="none" stroke={GREEN} strokeWidth={11} strokeLinecap="round" filter="url(#glow)" />
      </svg>
      <FormulaBox y={825} border={C.violet} opacity={prog(t, K.vall - 0.1, K.vall + 0.35)}>
        <Tex tex="A - A = 0" size={56} color={GREEN} glow={GREEN} />
      </FormulaBox>
      <PillTag c={c} at={K.destructiva - 0.25} until={P.p10} y={1420} text="INTERFERÈNCIA DESTRUCTIVA" bg={C.violet} color="#FFFFFF" border={GREEN} size={40} />
      <Badge c={c} kind="cientific" ring={C.violet} from={P.p9 + 0.1} until={P.p10} expr={E([P.p9, "thinking"], [K.destructiva, "smug"])} />
    </MathScene>
  );
};

// ═════════════════ BLOC 4 · PLATJA + REFRACCIÓ + LLEI DE SNELL ═════════════════
const P10: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const curveP = prog(t, K.perpendiculars - 0.5, K.perpendiculars + 0.9, easeOutCubic);
  const rayPaths = [
    "M 180 760 Q 270 1010 270 1240",
    "M 470 760 Q 560 1010 560 1240",
    "M 760 760 Q 850 1010 850 1240",
  ];
  return (
    <StoryScene c={c} from={P.p10} to={P.p11} backdrop="beach" mood="day" zoom={[1.0, 1.08]} punch={[K.tercer, K.perpendiculars]} enter="cut" exit="cut">
      {/* Vista aèria de Vice Beach exactament on es veuen les onades paral·leles a la costa (abans del text Rockstar a 3.6s) */}
      <BgClip c={c} file="clip_beach_aerial.mp4" from={P.p10} to={55.77} clipDurS={4.5} startFromS={1.75} clipEndS={3.55} darken={0.12} scale={1.16} transformOrigin="50% 62%" />
      {/* Després tall net a les onades arribant de cara a la platja */}
      <BgClip c={c} file="gameplay_beach_shore.mp4" from={55.67} to={P.p11} clipDurS={6.0} startFromS={2.85} darken={0.14} scale={1.32} transformOrigin="50% 82%" />
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        {rayPaths.map((d, i) => {
          const ev = evolvePath(curveP, d);
          const pt = getPointAtLength(d, getLength(d) * Math.max(0.02, curveP));
          return (
            <g key={i} opacity={0.88}>
              <path d={d} fill="none" stroke={C.cyan} strokeWidth={9} strokeLinecap="round" strokeDasharray={ev.strokeDasharray} strokeDashoffset={ev.strokeDashoffset} filter="url(#glow)" />
              {curveP > 0.1 && pt ? <Circle radius={12} fill={C.amber} style={{transform: `translate(${pt.x - 12}px, ${pt.y - 12}px)`}} /> : null}
            </g>
          );
        })}
      </svg>
    </StoryScene>
  );
};

const P11: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const travel = prog(t, P.p11 + 0.6, P.p12 - 0.3, easeOutCubic);
  const waveX = lerp(150, 860, travel);
  // Fons marí pujant de y=1440 (esquerra, profund) a y=1110 (dreta, sorra)
  const seabedAt = (x: number) => lerp(1450, 1115, clamp((x - 120) / 840));
  const surfaceY = 1040;
  const depthH = Math.max(45, seabedAt(waveX) - surfaceY);
  const vecLen = lerp(220, 62, clamp((waveX - 150) / 710));
  return (
    <MathScene c={c} from={P.p11} to={P.p12} punch={[K.refraccio, K.profunditat]} enter="cut" exit="cut">
      <HudVideo c={c} file="gameplay_beach_swells.mp4" from={P.p11} to={P.p12} clipDurS={7.0} label="REFRACCIÓ · AIGUA POC FONDA" y={425} h={340} accent={C.cyan} />
      <FormulaBox y={805} border={C.cyan} opacity={prog(t, K.refraccio - 0.1, K.refraccio + 0.4)}>
        <Tex tex="v = \sqrt{g \cdot h}" size={56} color={C.cyan} glow={C.cyan} />
      </FormulaBox>
      {/* Tall transversal del fons marí */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <Glows />
        {/* Aigua */}
        <path d={`M 90 ${surfaceY} L ${W - 90} ${surfaceY} L ${W - 90} 1115 L 120 1450 L 90 1450 Z`} fill="#0E3A5E" fillOpacity={0.55} />
        {/* Sorra / Fons marí */}
        <path d={`M 90 1450 L ${W - 90} 1115 L ${W - 90} 1510 L 90 1510 Z`} fill="#C29B59" fillOpacity={0.4} stroke={C.amber} strokeWidth={5} />
        {/* Superfície de l'aigua */}
        <line x1={90} y1={surfaceY} x2={W - 90} y2={surfaceY} stroke={C.cyan} strokeWidth={6} />
        {/* Cota de profunditat h */}
        <line x1={waveX} y1={surfaceY} x2={waveX} y2={surfaceY + depthH} stroke={C.amber} strokeWidth={5} strokeDasharray="8 6" />
        <text x={waveX - 42} y={surfaceY + depthH / 2 + 10} fontFamily={MONO} fontSize={34} fontWeight={900} fill={C.amber}>h</text>
        {/* Vector velocitat v que s'escurça */}
        <line x1={waveX} y1={surfaceY - 38} x2={waveX + vecLen} y2={surfaceY - 38} stroke={GREEN} strokeWidth={11} strokeLinecap="round" filter="url(#glow)" />
        <circle cx={waveX} cy={surfaceY - 38} r={11} fill="#FFFFFF" />
        <text x={waveX + vecLen / 2} y={surfaceY - 62} textAnchor="middle" fontFamily={MONO} fontSize={32} fontWeight={900} fill={GREEN}>
          {travel > 0.65 ? "v ↓ FRENA!" : "v RÀPIDA"}
        </text>
      </svg>
      <PillTag c={c} at={K.profunditat} until={P.p12} y={1565} text="MENYS PROFUNDITAT (h ↓) ⇒ FRENA EN SEC (v ↓)" bg="rgba(7,9,14,0.9)" color={C.amber} border={C.amber} size={32} />
      <Badge c={c} kind="cientific" from={P.p11 + 0.1} until={P.p12} expr={E([P.p11, "determined"], [K.profunditat, "surprised"])} />
    </MathScene>
  );
};

const P12: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  // 4 fronts d'ona d'escuma avançant contínuament de mar obert (diagonal) cap a la platja (paral·lel a la sorra)
  const bx = 76;
  const by = 970;
  const bw = W - 152;
  const bh = 550;
  const shoreY = by + 390;
  const waveFoamPath = (u: number, seed: number): string => {
    // u = 0 (mar obert dalt) -> 1 (trencant a la sorra). La punta dreta arriba abans a aigua poc fonda i frena -> l'angle es tanca!
    const yBase = lerp(by + 25, shoreY - 14, easeOutCubic(u));
    const tiltPx = lerp(175, 4, easeInOutCubic(u)); // desnivell esquerra->dreta que s'aplana en frenar la punta dreta
    let d = "";
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const s = i / steps; // 0 esquerra -> 1 dreta
      const x = lerp(bx + 24, bx + bw - 24, s);
      // Corba suau perquè la part dreta frena abans que l'esquerra
      const curveOffset = Math.pow(s, 1.35) * tiltPx - tiltPx * 0.45;
      const foamRipple = Math.sin(s * 24 + t * 5 + seed * 3.1) * (4 + u * 6);
      const y = yBase + curveOffset + foamRipple;
      d += `${i === 0 ? "M" : " L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };
  return (
    <MathScene c={c} from={P.p12} to={P.p13} punch={[K.snell, K.pivotar]} enter="cut" exit="cut">
      <HudVideo c={c} file={t < 73.22 ? "clip_beach_aerial.mp4" : "gameplay_beach_shore.mp4"} from={P.p12} to={P.p13}
        clipDurS={t < 73.22 ? 4.5 : 6.0} startFromS={t < 73.22 ? 1.8 : 2.85} clipEndS={t < 73.22 ? 3.55 : undefined}
        label="VICE BEACH · LLEI DE SNELL" y={425} h={340} accent={C.violet} />
      <FormulaBox y={805} border={C.violet} opacity={prog(t, K.snell - 0.15, K.snell + 0.35)}>
        <Tex tex="\frac{\sin\theta_1}{v_1} = \frac{\sin\theta_2}{v_2}" size={50} color="#FFFFFF" glow={C.violet} />
      </FormulaBox>
      {/* Simulació zenital d'una platja real (aigua profunda -> turquesa -> sorra amb para-sols) i ones d'escuma pivotant */}
      <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
        <defs>
          <clipPath id="snell-beach-clip">
            <rect x={bx} y={by} width={bw} height={bh} rx={28} />
          </clipPath>
          <linearGradient id="snell-sea-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#072B54" />
            <stop offset="48%" stopColor="#0F6DA3" />
            <stop offset="72%" stopColor="#26C6C2" />
            <stop offset="80%" stopColor="#8DECE6" />
          </linearGradient>
          <linearGradient id="snell-sand-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#CFA661" />
            <stop offset="28%" stopColor="#E9CC8B" />
            <stop offset="100%" stopColor="#DFBC72" />
          </linearGradient>
        </defs>
        <Glows />
        <g clipPath="url(#snell-beach-clip)">
          {/* Mar (profund -> somer) */}
          <rect x={bx} y={by} width={bw} height={bh} fill="url(#snell-sea-grad)" />
          {/* Sorra de platja amb riba ondulada natural */}
          <path d={`M ${bx} ${shoreY + 8} Q ${bx + bw * 0.25} ${shoreY - 12} ${bx + bw * 0.5} ${shoreY + 6} T ${bx + bw} ${shoreY - 6} L ${bx + bw} ${by + bh} L ${bx} ${by + bh} Z`} fill="url(#snell-sand-grad)" />
          {/* Riba d'escuma fina llepant la sorra */}
          <path d={`M ${bx} ${shoreY + 8} Q ${bx + bw * 0.25} ${shoreY - 12} ${bx + bw * 0.5} ${shoreY + 6} T ${bx + bw} ${shoreY - 6}`} fill="none" stroke="#FFFFFF" strokeWidth={10} opacity={0.72} strokeLinecap="round" />
          {/* Tovalloles i para-sols vistos des de dalt (reconeixible a l'instant com a platja) */}
          <rect x={bx + 150} y={shoreY + 68} width={64} height={36} rx={6} fill="#38BDF8" stroke="#1E293B" strokeWidth={3} transform={`rotate(-6 ${bx + 182} ${shoreY + 86})`} />
          <rect x={bx + 540} y={shoreY + 72} width={64} height={36} rx={6} fill="#F472B6" stroke="#1E293B" strokeWidth={3} transform={`rotate(5 ${bx + 572} ${shoreY + 90})`} />
          {[
            [bx + 260, shoreY + 86, "#EF4444", "#FFFFFF"],
            [bx + 470, shoreY + 94, "#F59E0B", "#FEF3C7"],
            [bx + 735, shoreY + 82, "#10B981", "#FFFFFF"],
          ].map(([ux, uy, c1, c2], idx) => (
            <g key={idx} transform={`translate(${ux} ${uy})`}>
              <circle cx={8} cy={8} r={34} fill="#000000" opacity={0.22} />
              <circle r={34} fill={String(c1)} stroke="#1E293B" strokeWidth={3.5} />
              <path d="M 0 -34 A 34 34 0 0 1 34 0 L 0 0 Z M 0 34 A 34 34 0 0 1 -34 0 L 0 0 Z" fill={String(c2)} />
              <circle r={5} fill="#1E293B" />
            </g>
          ))}
          {/* 4 fronts d'ona d'escuma blanca que arriben en diagonal i pivoten en frenar */}
          {[0, 1, 2, 3].map((i) => {
            const u = ((t - P.p12) * 0.28 + i * 0.25) % 1;
            const d = waveFoamPath(u, i);
            const alpha = Math.sin(u * Math.PI) * 0.95;
            return (
              <g key={i} opacity={alpha}>
                <path d={d} fill="none" stroke="#67E8F9" strokeWidth={18 + u * 8} strokeLinecap="round" opacity={0.35} />
                <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={8 + u * 6} strokeLinecap="round" />
              </g>
            );
          })}
          {/* Indicadors discrets de velocitat: ràpida a mar obert, frena prop de la sorra */}
          <g opacity={0.92}>
            <text x={bx + 42} y={by + 58} fontFamily={MONO} fontSize={24} fontWeight={900} fill={GREEN}>v₁ RÀPIDA (FONDO)</text>
            <text x={bx + bw - 42} y={shoreY - 34} textAnchor="end" fontFamily={MONO} fontSize={24} fontWeight={900} fill={RED}>v₂ FRENA ↘ PIVOTA</text>
          </g>
        </g>
        {/* Marc de la finestra de simulació */}
        <rect x={bx} y={by} width={bw} height={bh} rx={28} fill="none" stroke={C.cyan} strokeWidth={4} opacity={0.75} />
      </svg>
      <PillTag c={c} at={K.pivotar - 0.1} until={P.p13} y={1570} text="TOTA L'ONADA PIVOTA DE FRONT!" bg={C.cyan} color="#06121A" border="#FFFFFF" size={36} />
      <Badge c={c} kind="cientific" ring={C.violet} from={P.p12 + 0.1} until={P.p13} expr={E([P.p12, "proud"], [K.pivotar, "happy"])} />
      <CabraExplica c={c} from={P.p12 + 0.2} until={P.p13} side="right" y={1735} scale={0.88} pointAt={{x: 540, y: 1220}}
        gestures={[{at: P.p12, g: "point"}, {at: K.pivotar, g: "thumbsUp"}]} expr={E([P.p12, "surprised"], [K.pivotar, "proud"])} />
    </MathScene>
  );
};

// ═════════════════ BLOC 5 · CLIFFHANGER PART 2 + CTA + BUCLE ═════════════════
const P13: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const rayP = prog(t, K.retrovisors - 0.15, K.retrovisors + 1.1, easeOutCubic);
  const zoomP = prog(t, K.retrovisors - 0.4, P.p14, easeInOutCubic);
  const ray1 = "M 180 650 L 420 1010 L 890 700";
  const ray2 = "M 880 1220 L 420 1010 L 160 1260";
  const ev1 = evolvePath(rayP, ray1);
  const ev2 = evolvePath(rayP, ray2);
  return (
    <>
      <StoryScene c={c} from={P.p13} to={P.p14} backdrop="city-night" mood="night" zoom={[1.0, 1.06]} punch={[K.retrovisors, K.exploti]} enter="cut" exit="cut">
        {/* Enquadrat cap a l'esquerra (objectPosition 16% 58%) i saltant el primer segon perquè es vegi enorme el retrovisor i la reflexió */}
        <BgClip c={c} file="clip_trailer2_mirror.mp4" from={P.p13} to={82.92} clipDurS={5.3} startFromS={1.1} darken={0.14} objectPosition="18% 58%" scale={1.16} transformOrigin="38% 60%" />
        <BgClip c={c} file="clip_mirror_closeup_rt.mp4" from={82.82} to={P.p14} clipDurS={5.3} startFromS={1.15} darken={0.12} objectPosition="14% 58%" scale={lerp(1.22, 1.48, zoomP)} transformOrigin="34% 58%" />
        {rayP > 0.01 ? (
          <svg width={W} height={H} style={{position: "absolute", inset: 0, pointerEvents: "none"}}>
            <Glows />
            <path d={ray1} fill="none" stroke={C.cyan} strokeWidth={8} strokeLinecap="round" strokeDasharray={ev1.strokeDasharray} strokeDashoffset={ev1.strokeDashoffset} filter="url(#glow)" opacity={0.85} />
            <path d={ray2} fill="none" stroke={C.violet} strokeWidth={8} strokeLinecap="round" strokeDasharray={ev2.strokeDasharray} strokeDashoffset={ev2.strokeDashoffset} filter="url(#glow)" opacity={0.85} />
          </svg>
        ) : null}
        <PillTag c={c} at={K.retrovisors - 0.1} until={P.p14} y={485} text="PART 2 · RETROVISORS & RAY-TRACING" bg="rgba(7,9,14,0.86)" color={C.cyan} border={C.violet} size={35} />
      </StoryScene>
      <Flash c={c} at={K.exploti} dur={0.22} color={RED} max={0.38} />
    </>
  );
};

const P14: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p14} to={P.p15} backdrop="city-night" mood="warm" zoom={[1.02, 1.1]} punch={[K.part2, K.segueix]} enter="cut" exit="cut">
      <BgClip c={c} file="clip_vice_night_cars.mp4" from={P.p14} to={P.p15} clipDurS={2.4} opacity={0.42} darken={0.35} />
      <PillTag c={c} at={K.part2 - 0.2} until={P.p15} y={530} text="PRÒXIMAMENT · PART 2" bg={C.violet} color="#FFFFFF" border={C.cyan} size={46} rot={-2} />
      <Character c={c} kind="estudiant" framing="bust" x={250} y={1180} scale={1.06} state="point" speaking
        lookAt={{x: 620, y: 1420}} expr={E([P.p14, "happy"], [K.segueix, "wink"])} reacts={[K.part2, K.segueix]} />
      <Prop c={c} kind="consola" x={830} y={1320} scale={0.68} value={0.2} />
      <CabraExplica c={c} from={P.p14 + 0.08} until={P.p15} side="right" y={1740} scale={0.95} pointAt={{x: 540, y: 1420}}
        gestures={[{at: P.p14, g: "celebrate"}, {at: K.part2, g: "thumbsUp"}, {at: K.segueix, g: "point"}]}
        expr={E([P.p14, "happy"], [K.segueix, "wink"])} />
      <FollowCTA c={c} likeTime={K.part2} followTime={K.segueix} label="SEGUEIX-ME" y={1420} />
    </StoryScene>
  );
};

const P15: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  return (
    <StoryScene c={c} from={P.p15} to={P.end} backdrop="room-night" mood="night" zoom={[1.04, 1.16]} punch={[K.fisica, K.motiu]} enter="cut" exit="cut">
      <BgClip c={c} file="clip_boats_waves.mp4" from={P.p15} to={P.end} clipDurS={3.2} startFromS={0.9} darken={0.14} scale={1.15} transformOrigin="50% 78%" />
    </StoryScene>
  );
};

export const ReelGTA6AiguaPart1: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles = true, sfxGain = 1.65}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  const {t} = c;
  const q = K.motiu + 0.55;
  const through = prog(t, q, q + 0.55, easeInCubic);
  const lp = prog(t, q + 0.25, q + 0.85, easeOutCubic);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={false} sfxGain={sfxGain} duck>
      <P1 c={c} /><P2 c={c} /><P3 c={c} /><P4 c={c} /><P5 c={c} />
      <P6 c={c} /><P7 c={c} /><P8 c={c} /><P9 c={c} /><P10 c={c} />
      <P11 c={c} /><P12 c={c} /><P13 c={c} /><P14 c={c} />
      <AbsoluteFill style={{transform: `scale(${1 + 3.8 * through})`, transformOrigin: "540px 960px", opacity: 1 - prog(t, q + 0.2, q + 0.48)}}>
        <P15 c={c} />
      </AbsoluteFill>
      {/* Bucle perfecte: zoom-through + flash cap al fotograma 0 (P1 congelat a t=0) */}
      <Flash c={c} at={q + 0.2} dur={0.35} />
      {t >= q + 0.25 ? (
        <AbsoluteFill style={{opacity: prog(t, q + 0.25, q + 0.52), transform: lp < 1 ? `scale(${lerp(0.65, 1, lp)})` : undefined}}>
          <P1 c={{...c, t: 0, frame: 0}} />
        </AbsoluteFill>
      ) : null}
      {showSubtitles && c.frame > 0 ? <Captions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
