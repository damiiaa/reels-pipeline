/**
 * Reel-Socorrista — El socorrista i la llum: Llei de Snell + Principi de Fermat.
 * Font: guions/guio_actual.md + guions/storyboard.json + public/audio/timestamps.json.
 * Bucle perfecte platja→platja: l'últim fotograma és exactament el fotograma 0.
 */
import React, {useMemo} from "react";
import {AbsoluteFill} from "remotion";
import {evolvePath, getLength, getPointAtLength} from "@remotion/paths";
import {Trail} from "@remotion/motion-blur";
import type {MathReelProps} from "./lib/types";
import {
  C, MONO, W, H, PLOT,
  ReelStage, useReel, shepardRiser, accelClicks,
  clamp, lerp, prog, win, blink, sp, easeOutCubic, easeInOutCubic, idleFloat,
  Glows, fx, Tex, FormulaBox, Odometer, SceneBridge,
  CtaHeartAndFollow, CabraMallorquina, Avatar2D, CameraDirector,
  type Ctx, type Sfx, type HudMode, type AvatarState,
} from "./lib/reelKit";

// ── Claus temporals (CRONOLÒGIC; a partir dels temps REALS de timestamps.json) ──
const KEY_SPEC = {
  ofegant: ["ofegant", 0.15, 0.44],
  instint: ["instint", 1.35, 1.7],
  recta: ["recta", 5.35, 5.7],
  curta: ["curta", 6.85, 7.2],
  corres: ["corres", 8.6, 8.92],
  rapid1: ["rapid", 9.55, 9.88],
  nedant: ["nedant", 10.15, 10.48],
  vida: ["vida", 13.5, 13.84],
  doblega: ["doblega", 15.98, 16.32],
  vorera: ["vorera", 17.22, 17.56],
  bogeria: ["bogeria", 18.86, 19.2],
  llum: ["llum", 19.55, 19.92],
  laser: ["laser", 23.15, 23.52],
  frena: ["frena", 24.38, 24.74],
  torca: ["torca", 25.65, 26.0],
  snell: ["snell", 29.24, 29.59],
  trepitja: ["trepitja", 30.58, 30.94],
  vertical: ["vertical", 32.92, 33.28],
  fermat: ["fermat", 36.04, 36.4],
  curt: ["curt", 38.06, 38.42],
  rapid2: ["rapid", 39.78, 40.14],
  volat: ["volat", 40.82, 41.18],
  like: ["like", 41.66, 42.02],
  segueix: ["segueix", 42.12, 42.48],
  instint2: ["instint", 44.14, 44.5],
  quan: ["quan", 46.22, 46.58],
} as const;
const KEYWORDS = new Set([
  "ofegant", "instint", "recta", "curta", "ràpid", "nedant", "vida", "doblega", "vorera",
  "bogeria", "llum", "làser", "frena", "torça", "snell", "trepitja", "vertical", "fermat",
  "curt", "like", "segueix-me", "quan",
]);
const FIXES: Record<string, string> = {snel: "Snell", isnel: "Snell", laser: "làser"};
type K = Record<keyof typeof KEY_SPEC, number>;
type Cx = Ctx<K>;

const modeAt = (c: Cx): HudMode => {
  const {t, K} = c;
  if (t < K.instint) return {label: "MODE: RESCAT", color: C.cyan};
  if (t < K.recta) return {label: "MODE: RESCAT", color: C.coral, alert: true};
  if (t < K.corres) return {label: "RUTA: RECTA?", color: C.amber};
  if (t < K.vida) return {label: "RECTA: T+", color: C.cyan};
  if (t < K.doblega) return {label: "RUTA: ERRÒNIA", color: C.coral, alert: true};
  if (t < K.bogeria) return {label: "RUTA: ÒPTIMA", color: C.amber};
  if (t < K.torca) return {label: "MITJÀ: AIRE → AIGUA", color: C.violet};
  if (t < K.fermat) return {label: "LLEI DE SNELL", color: C.violet};
  if (t < K.like) return {label: "FERMAT: MÍNIM TEMPS", color: C.amber};
  return {label: "CTA ▸ BUCLE", color: C.cyan};
};

const buildSfx = (K: K): Sfx[] => [
  {file: "impact", at: K.ofegant, vol: 1},
  {file: "alert", at: K.instint, vol: 0.7},
  {file: "click", at: K.recta, vol: 0.9},
  {file: "whoosh", at: K.nedant, vol: 0.9, rate: 0.7},
  {file: "alert", at: K.vida, vol: 0.8},
  {file: "alert", at: K.vida + 0.28, vol: 0.6},
  {file: "whoosh", at: K.doblega, vol: 0.9, rate: 1.15},
  {file: "pop", at: K.llum, vol: 0.9},
  {file: "click", at: K.laser, vol: 0.9, rate: 1.4},
  ...accelClicks(K.laser + 0.1, 6),
  {file: "whoosh", at: K.torca, vol: 0.95, rate: 1.3},
  {file: "pop", at: K.snell, vol: 0.9},
  {file: "impact", at: K.fermat, vol: 0.9},
  {file: "whoosh", at: K.rapid2, vol: 0.8, rate: 0.75},
  ...shepardRiser(K.rapid2 + 0.4, K.like),
  {file: "pop", at: K.like, vol: 0.9},
  {file: "click", at: K.segueix, vol: 0.9},
  {file: "alert", at: K.instint2, vol: 0.55},
  {file: "whoosh", at: K.quan, vol: 0.9, rate: 0.6},
];

// ── Geometria de la platja (px del llenç; vorera vertical a SHORE) ──
type Pt = {x: number; y: number};
const SHORE = 560;
const S: Pt = {x: 210, y: 1120}; // socorrista (arena)
const D: Pt = {x: 900, y: 590}; // banyista que s'ofega (aigua)
const CROSS: Pt = {x: SHORE, y: 851}; // on la recta creua la vorera
const KNEE: Pt = {x: SHORE, y: 705}; // colze òptim (mínim temps, Fermat)
const V_SAND = 260; // px/s simulats (arena)
const V_WATER = 104; // px/s simulats (aigua, 2.5× més lent)
const STRAIGHT_D = `M ${S.x} ${S.y} L ${D.x} ${D.y}`;
const BENT_D = `M ${S.x} ${S.y} L ${KNEE.x} ${KNEE.y} L ${D.x} ${D.y}`;
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
/** getPointAtLength segur (els camins del reel són sempre vàlids). */
const ptAt = (d: string, len: number): Pt => {
  const p = getPointAtLength(d, len);
  return p ? {x: p.x, y: p.y} : {x: 0, y: 0};
};
const onSeg = (a: Pt, b: Pt, d: number): Pt => {
  const k = clamp(d / dist(a, b), 0, 1);
  return {x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k)};
};
/** Posició sobre una ruta de dos trams (arena → aigua) al temps simulat `tau` (s). */
const routePos = (p0: Pt, p1: Pt, p2: Pt, tau: number): Pt => {
  const t1 = dist(p0, p1) / V_SAND;
  if (tau <= 0) return p0;
  if (tau < t1) return onSeg(p0, p1, V_SAND * tau);
  return onSeg(p1, p2, V_WATER * (tau - t1));
};
const routeTime = (p0: Pt, p1: Pt, p2: Pt) => dist(p0, p1) / V_SAND + dist(p1, p2) / V_WATER;
const T_STRAIGHT = routeTime(S, CROSS, D);
const T_BENT = routeTime(S, KNEE, D);
const STRAIGHT_SPEEDUP = 0.72; // la recta s'ofega a l'aigua: arriba ~0,9 s després del triomf de la groga
const BENT_SPEEDUP = 3.2; // la groga arranca a `vida` i guanya el duel just a `doblega` (~16,2 s)

// ── Càmera cinematogràfica dels Blocs 1-2 (clau inicial centrada = fotograma 0 idèntic al bucle) ──
const BEACH_CAM = [
  {at: 0, cam: {x: W / 2, y: H / 2, z: 1}}, // identitat: fotograma 0 == fotograma del bucle
  {at: 0.7, cam: {x: 700, y: 810, z: 1.5}}, // push-in impactant cap a la víctima (blur auto del CameraDirector)
  {at: 2.4, cam: {x: 835, y: 685, z: 1.72}},
  {at: 5.6, cam: {x: 400, y: 1040, z: 1.3}},
  {at: 8.8, cam: {x: 520, y: 950, z: 1.22}},
  {at: 11.4, cam: {x: 640, y: 880, z: 1.12}},
  {at: 14.2, cam: {x: W / 2, y: H / 2, z: 1}}, // vista sencera estable per al duel de cronòmetres
] as const;

// ── Geometria òptica (interfície horitzontal aire-aigua a IF_Y) ──
const IF_Y = 800;
const HIT: Pt = {x: 540, y: IF_Y};
const SRC: Pt = {x: 310, y: 480};
const TH1 = Math.atan2(HIT.x - SRC.x, IF_Y - SRC.y); // angle d'incidència des de la normal
const N2 = 1.33; // [COMPROBAR] índex de refracció de l'aigua
const TH2 = Math.asin(Math.sin(TH1) / N2);
const RAY_LEN = 380;
const INCIDENT_D = `M ${SRC.x} ${SRC.y} L ${HIT.x} ${HIT.y}`;
const LEN_I = getLength(INCIDENT_D);
const refrEnd = (th2: number): Pt => ({x: HIT.x + RAY_LEN * Math.sin(th2), y: HIT.y + RAY_LEN * Math.cos(th2)});
const GEO_D = `M ${SRC.x} ${SRC.y} L ${refrEnd(TH2).x} ${refrEnd(TH2).y}`; // recta geomètrica (més curta, descartada)
/** Arc SVG (convenció matemàtica: angles en rad, y cap amunt) com a polilínia. */
const arcD = (cx: number, cy: number, r: number, a0: number, a1: number, steps = 20): string => {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = lerp(a0, a1, i / steps);
    d += `${i === 0 ? "M" : " L"} ${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
  }
  return d;
};
const ARC1_D = arcD(HIT.x, HIT.y, 95, Math.PI / 2, Math.PI / 2 + TH1);
const LAB1 = ptAt(ARC1_D, getLength(ARC1_D) / 2);
/** Ona sinusoide horitzontal (mar / vidre). */
const waveD = (y: number, amp: number, phase: number, x0: number, x1: number): string => {
  let d = "";
  for (let x = x0; x <= x1; x += 26) d += `${d ? " L" : "M"} ${x} ${(y + Math.sin(x * 0.018 + phase) * amp).toFixed(1)}`;
  return d;
};

// ── Petites peces UI ──
const Dot: React.FC<{p: Pt; r: number; color: string}> = ({p, r, color}) => (
  <div style={{position: "absolute", left: p.x - r, top: p.y - r, width: r * 2, height: r * 2, borderRadius: r, background: color, boxShadow: `0 0 ${r * 2}px ${color}`}} />
);
const Chip: React.FC<{c: Cx; x: number; y: number; text: string; color: string; at: number; size?: number; offAt?: number}> = ({c, x, y, text, color, at, size = 46, offAt}) => {
  const s = sp(c, at);
  if (s <= 0) return null;
  const off = offAt !== undefined ? 1 - prog(c.t, offAt, offAt + 0.3) : 1;
  if (off <= 0) return null;
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * clamp(s)})`, opacity: clamp(s * 1.5) * off, fontFamily: MONO, fontSize: size, fontWeight: 800, color, letterSpacing: 3, textShadow: `0 0 18px ${color}88`, whiteSpace: "nowrap"}}>
      {text}
    </div>
  );
};

// ── MÓN PLATJA (zenital): estat purament funció de c.t ──
const BeachWorld: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const pShore = prog(t, 0.25, 0.9);
  const pStraight = prog(t, K.instint + 0.1, K.recta + 0.6);
  // Ruta GROGA: només neix a `vida` (Bloc 2). Al Bloc 1 (hook) NOMÉS es traca la blava.
  const pBent = prog(t, K.vida, K.vida + 0.6);
  const duel = t >= K.vida; // duel de cronòmetres dins el Bloc 2: blava vs. groga en paral·lel
  const tauS = clamp((t - K.corres) * STRAIGHT_SPEEDUP, 0, T_STRAIGHT);
  const tauB = clamp((t - K.vida - 0.6) * BENT_SPEEDUP, 0, T_BENT);
  const posS = routePos(S, CROSS, D, tauS);
  const posB = routePos(S, KNEE, D, tauB);
  const slowS = tauS >= dist(S, CROSS) / V_SAND; // el corredor de la recta ja és dins l'aigua (frena)
  const wonB = tauB >= T_BENT; // la groga arriba ABANS que la blava: guanya el duel
  const colorS = wonB ? C.gray : slowS ? C.coral : C.cyan;
  const sinkY = D.y + Math.min(24, Math.max(0, t - K.ofegant) * 7) + idleFloat(c, 4, 0.8);
  const shoreD = `M ${SHORE} ${PLOT.top} L ${SHORE} ${PLOT.bottom}`;
  const voreraPulse = win(t, K.vorera, K.vorera + 1.0, 0.1, 0.5);
  // Avatars 2D (procedimentals, deterministes en t): només als Blocs 1-2 (fade abans del morph).
  const avOpacity = win(t, 0, K.bogeria + 0.3, 0, 0.4);
  const guardMoving = t >= K.corres;
  const guardPos = guardMoving ? posS : {x: S.x, y: S.y + idleFloat(c, 3, 0.7, 2)};
  const guardState: AvatarState =
    t >= K.corres ? "walk" : t >= K.recta ? "think" : t >= K.instint + 0.15 ? "point" : "idle";
  const victimState: AvatarState = t >= K.ofegant + 0.1 ? "panic" : "drown";
  return (
    <CameraDirector t={t} keys={BEACH_CAM}>
    <AbsoluteFill>
      {/* Contrast fort de l'obertura: arena amber saturada vs. aigua cyan (fade-in 0→0,5 s; el fotograma 0 queda idèntic al del bucle) */}
      <div style={{position: "absolute", left: PLOT.left, top: PLOT.top, width: SHORE - PLOT.left, height: PLOT.bottom - PLOT.top, background: `linear-gradient(100deg, ${C.amber}42 0%, ${C.amber}1E 62%, ${C.amber}0A 100%)`, opacity: prog(t, 0, 0.5)}} />
      <div style={{position: "absolute", left: SHORE, top: PLOT.top, width: PLOT.right - SHORE, height: PLOT.bottom - PLOT.top, background: `linear-gradient(100deg, ${C.cyan}14 0%, ${C.cyan}33 58%, ${C.cyan}4D 100%)`, opacity: prog(t, 0, 0.5)}} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows />
        {[760, 950, 1140].map((y, i) => (
          <path key={i} d={waveD(y, 11, t * 1.3 + i * 2, SHORE + 25, PLOT.right - 25)} stroke={C.cyan} strokeWidth={3.5} fill="none" opacity={0.3} />
        ))}
        <path d={shoreD} stroke={C.white} strokeWidth={t >= K.recta ? 5 : 3} opacity={0.5} {...(pShore < 1 ? evolvePath(pShore, shoreD) : {})} />
        {pStraight > 0 &&
          (pStraight < 1 ? (
            <path d={STRAIGHT_D} stroke={C.cyan} strokeWidth={6} fill="none" strokeLinecap="round" filter={fx().glow} {...evolvePath(pStraight, STRAIGHT_D)} />
          ) : (
            <path d={STRAIGHT_D} stroke={duel ? C.gray : C.cyan} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray="16 14" opacity={duel ? 0.4 : 0.95} filter={fx().glow} />
          ))}
        {pBent > 0 &&
          (pBent < 1 ? (
            <path d={BENT_D} stroke={C.amber} strokeWidth={7} fill="none" strokeLinecap="round" filter={fx().glow} {...evolvePath(pBent, BENT_D)} />
          ) : (
            <path d={BENT_D} stroke={C.amber} strokeWidth={duel ? 9 : 7} fill="none" strokeLinecap="round" opacity={0.95} filter={fx().glow} />
          ))}
        {voreraPulse > 0 && <circle cx={KNEE.x} cy={KNEE.y} r={18 + prog(t, K.vorera, K.vorera + 1.0) * 90} fill="none" stroke={C.amber} strokeWidth={5} opacity={voreraPulse * 0.8} />}
        {t >= K.ofegant &&
          [0, 1, 2].map((i) => {
            const ph = ((t - K.ofegant) * 0.8 + i / 3) % 1;
            return <circle key={i} cx={D.x} cy={sinkY} r={26 + ph * 130} fill="none" stroke={C.coral} strokeWidth={6 - ph * 4} opacity={(1 - ph) * 0.65} />;
          })}
        {/* Bombolles de l'ofegament: ja pugen des del fotograma 0 (deterministes) */}
        {avOpacity > 0 &&
          [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ph = (t * 0.55 + i * 0.37) % 1;
            return <circle key={`b${i}`} cx={D.x - 46 + ((i * 53) % 92)} cy={sinkY + 26 - ph * 150} r={3 + (i % 3) * 2} fill="none" stroke={C.cyan} strokeWidth={2.5} opacity={(1 - ph) * 0.75 * avOpacity} />;
          })}
        {/* Cop d'aigua a `ofegant`: esclat de gotes coral sincronitzat amb impact.wav */}
        {t >= K.ofegant &&
          t < K.ofegant + 0.9 &&
          [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
            const p = prog(t, K.ofegant, K.ofegant + 0.9, easeOutCubic);
            const ang = (i / 12) * Math.PI * 2 + 0.3;
            return <circle key={`s${i}`} cx={D.x + Math.cos(ang) * p * 150} cy={sinkY + Math.sin(ang) * p * 82} r={9 * (1 - p) + 2} fill={C.coral} opacity={(1 - p) * 0.9} />;
          })}
      </svg>
      {t >= K.ofegant && t < K.ofegant + 0.3 && (
        <AbsoluteFill style={{background: C.coral, opacity: 0.16 * (1 - prog(t, K.ofegant, K.ofegant + 0.3)), pointerEvents: "none"}} />
      )}
      <Dot p={{x: S.x, y: S.y + idleFloat(c, 3, 0.7, 2)}} r={13} color={C.cyan} />
      <Dot p={{x: D.x, y: sinkY}} r={12} color={C.coral} />
      {t >= K.ofegant && (
        <div style={{position: "absolute", left: D.x - 30, top: sinkY - 30, width: 60, height: 60, borderRadius: 30, border: `3px solid ${C.coral}`, opacity: blink(t, 2.4) ? 0.8 : 0.2}} />
      )}
      {tauS > 0.01 && tauS < T_STRAIGHT && (
        <Trail lagInFrames={posS.x > SHORE ? 0.5 : 0.18} layers={5} trailOpacity={0.4}>
          <div style={{position: "absolute", left: posS.x - 12, top: posS.y - 12, width: 24, height: 24, borderRadius: 12, background: C.cyan, boxShadow: `0 0 22px ${C.cyan}`}} />
        </Trail>
      )}
      {tauB > 0.01 && tauB < T_BENT && (
        <Trail lagInFrames={posB.x > SHORE ? 0.5 : 0.18} layers={5} trailOpacity={0.45}>
          <div style={{position: "absolute", left: posB.x - 13, top: posB.y - 13, width: 26, height: 26, borderRadius: 13, background: C.amber, boxShadow: `0 0 24px ${C.amber}`}} />
        </Trail>
      )}
      <Chip c={c} x={S.x - 44} y={S.y + 34} text="TU" color={C.cyan} at={0.6} />
      <Chip c={c} x={315} y={540} text="ARENA" color={C.amber} at={K.recta} />
      <Chip c={c} x={785} y={540} text="AIGUA" color={C.cyan} at={K.recta} />
      <Chip c={c} x={700} y={812} text="¿LA MÉS CURTA?" color={C.cyan} at={K.curta} offAt={K.vida} size={42} />
      {t >= K.corres && (
        <div style={{position: "absolute", top: 320, right: 70, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 14, fontFamily: MONO}}>
          <div style={{fontSize: 44, fontWeight: 800, letterSpacing: 2, color: colorS}}>
            RECTA <Odometer c={c} start={K.corres} value={tauS} decimals={1} size={44} color={colorS} /> s
          </div>
          {duel && (
            <div style={{fontSize: 44, fontWeight: 800, letterSpacing: 2, color: C.amber}}>
              CORBA <Odometer c={c} start={K.vida + 0.6} value={tauB} decimals={1} size={44} color={C.amber} /> s
            </div>
          )}
          {wonB && <div style={{fontSize: 40, fontWeight: 800, color: C.amber}}>✓ GUANYADORA</div>}
          {wonB && <div style={{fontSize: 40, fontWeight: 800, color: C.coral, opacity: blink(t, 3) ? 1 : 0.25}}>RECTA +2,4 s</div>}
        </div>
      )}
      {avOpacity > 0 && (
        <>
          <Avatar2D c={c} kind="dona" state={victimState} facing="left" x={D.x} y={sinkY - 30} scale={0.8} color={C.coral} opacity={avOpacity} />
          <Avatar2D c={c} kind="socorrista" state={guardState} facing="right" x={guardPos.x} y={guardPos.y - 14} scale={0.85} color={C.coral} opacity={avOpacity} />
        </>
      )}
    </AbsoluteFill>
    </CameraDirector>
  );
};

// ── MÓN ÒPTIC (raig làser a la frontera aire-aigua) ──
const OpticsWorld: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const pIn = prog(t, K.llum, K.laser);
  const pRefr = prog(t, K.torca, K.torca + 0.7);
  const bend = prog(t, K.torca, K.torca + 0.55, easeInOutCubic);
  const dense = prog(t, K.trepitja, K.vertical, easeInOutCubic);
  const th2 = lerp(TH2, TH2 * 0.72, dense); // més dens → s'apropa a la normal
  const ang = lerp(TH1, th2, bend);
  const end = refrEnd(ang);
  const REFR_D = `M ${HIT.x} ${HIT.y} L ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
  const photon = ptAt(INCIDENT_D, pIn * LEN_I);
  const pNorm = prog(t, K.laser, K.laser + 0.5);
  const normD = `M ${HIT.x} ${IF_Y - 160} L ${HIT.x} ${IF_Y + 170}`;
  const pArc1 = prog(t, K.snell, K.snell + 0.8);
  const pArc2 = prog(t, K.snell + 0.3, K.snell + 1.1);
  const arc2 = arcD(HIT.x, HIT.y, 115, -Math.PI / 2, th2 - Math.PI / 2);
  const lab2 = ptAt(arc2, getLength(arc2) / 2);
  const pGeo = prog(t, K.curt, K.curt + 0.9);
  const fast = t >= K.rapid2;
  return (
    <AbsoluteFill>
      <div style={{position: "absolute", left: PLOT.left, top: IF_Y, width: PLOT.right - PLOT.left, height: PLOT.bottom - IF_Y, background: `${C.cyan}0E`, borderTop: `3px solid ${C.cyan}66`}} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows />
        {[950, 1120].map((y, i) => (
          <path key={i} d={waveD(y, 8, t * 1.1 + i * 2, PLOT.left + 25, PLOT.right - 25)} stroke={C.cyan} strokeWidth={3} fill="none" opacity={0.14} />
        ))}
        {pNorm > 0 && <path d={normD} stroke={C.gray} strokeWidth={3} opacity={0.6} {...(pNorm < 1 ? evolvePath(pNorm, normD) : {})} />}
        {pGeo > 0 &&
          (pGeo < 1 ? (
            <path d={GEO_D} stroke={C.gray} strokeWidth={5} fill="none" {...evolvePath(pGeo, GEO_D)} />
          ) : (
            <path d={GEO_D} stroke={C.gray} strokeWidth={5} fill="none" strokeDasharray="14 12" opacity={fast ? 0.25 : 0.7} />
          ))}
        {pIn > 0 && <path d={INCIDENT_D} stroke={C.white} strokeWidth={7} fill="none" strokeLinecap="round" filter={fx().glow} {...(pIn < 1 ? evolvePath(pIn, INCIDENT_D) : {})} />}
        {t >= K.frena && pRefr <= 0 && <path d={REFR_D} stroke={C.cyan} strokeWidth={5} fill="none" opacity={0.16} />}
        {pRefr > 0 && <path d={REFR_D} stroke={fast ? C.amber : C.cyan} strokeWidth={fast ? 9 : 7} fill="none" strokeLinecap="round" filter={fx().glow} {...(pRefr < 1 ? evolvePath(pRefr, REFR_D) : {})} />}
        {t >= K.frena &&
          [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((k, i) => {
            const pt = ptAt(REFR_D, k * RAY_LEN * 0.9);
            const o = win(t, K.frena + i * 0.14, K.torca + 1.4, 0.15, 0.4);
            return o > 0 ? <circle key={i} cx={pt.x} cy={pt.y} r={6} fill={C.cyan} opacity={o * 0.8} /> : null;
          })}
        {t >= K.laser &&
          t < K.torca + 0.6 &&
          [0, 1].map((i) => {
            const ph = ((t - K.laser) * 1.4 + i / 2) % 1;
            return <circle key={i} cx={HIT.x} cy={HIT.y} r={14 + ph * 70} fill="none" stroke={C.violet} strokeWidth={4} opacity={(1 - ph) * 0.7} />;
          })}
        {pArc1 > 0 && <path d={ARC1_D} stroke={C.violet} strokeWidth={5} fill="none" filter={fx().glow} {...(pArc1 < 1 ? evolvePath(pArc1, ARC1_D) : {})} />}
        {pArc2 > 0 && <path d={arc2} stroke={C.amber} strokeWidth={5} fill="none" filter={fx().glow} {...(pArc2 < 1 ? evolvePath(pArc2, arc2) : {})} />}
      </svg>
      {pIn > 0 && pIn < 1 && <Dot p={photon} r={11} color={C.white} />}
      <Dot p={SRC} r={12} color={C.violet} />
      {pArc1 > 0.6 && (
        <div style={{position: "absolute", left: LAB1.x - 78, top: LAB1.y - 84, opacity: clamp(sp(c, K.snell + 0.5))}}>
          <Tex tex="\theta_1" size={52} color={C.violet} glow={C.violet} />
        </div>
      )}
      {pArc2 > 0.6 && (
        <div style={{position: "absolute", left: lab2.x + 12, top: lab2.y - 24, opacity: clamp(sp(c, K.snell + 0.8))}}>
          <Tex tex="\theta_2" size={52} color={C.amber} glow={C.amber} />
        </div>
      )}
      <Chip c={c} x={300} y={560} text="AIRE · n₁≈1,00" color={C.gray} at={K.llum} size={44} />
      <Chip c={c} x={810} y={960} text="AIGUA · n₂≈1,33" color={dense > 0 ? C.violet : C.cyan} at={K.frena} size={44} />
      {pGeo > 0.5 && <Chip c={c} x={320} y={720} text="CAMÍ MÉS CURT ✗" color={C.gray} at={K.curt + 0.4} size={44} />}
      {fast && <Chip c={c} x={660} y={1060} text="CAMÍ MÉS RÀPID ✓" color={C.amber} at={K.rapid2} size={46} />}
    </AbsoluteFill>
  );
};

// ── BLOC 1 [0-4,4s]: hook — platja zenital vista de dalt; l'alarma neix a `ofegant` ──
const BlocHook: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const a = win(t, 0, K.corres + 0.3, 0, 0.3);
  if (a <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: a}}>
      <BeachWorld c={c} />
    </AbsoluteFill>
  );
};

// ── BLOC 2 [4-15s]: tensió — la recta corre ràpid a l'arena, s'ofega a l'aigua ──
const BlocTensio: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const a = win(t, K.corres, K.bogeria + 0.2, 0.25, 0.2);
  if (a <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: a}}>
      <BeachWorld c={c} />
    </AbsoluteFill>
  );
};

// ── BLOC 3 [15-31s]: giro — la corba guanya; morph socorrista→fotó; el làser es torça ──
const BlocGiro: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const a = win(t, K.bogeria - 0.2, K.snell + 0.25, 0.2, 0.25);
  if (a <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: a}}>
      <SceneBridge c={c} from={<BeachWorld c={c} />} to={<OpticsWorld c={c} />} start={K.bogeria} duration={1.0} />
    </AbsoluteFill>
  );
};

// ── BLOC 4 [31-49s]: clímax — Snell + Fermat; morph de tornada a la platja ──
const BlocClimax: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const a = win(t, K.snell - 0.2, K.like + 0.25, 0.2, 0.25);
  if (a <= 0) return null;
  const opSnell = win(t, K.snell, K.rapid2 + 0.3, 0.25, 0.3);
  const opFermat = win(t, K.fermat, K.rapid2 + 0.4, 0.25, 0.3);
  return (
    <AbsoluteFill style={{opacity: a}}>
      <SceneBridge c={c} from={<OpticsWorld c={c} />} to={<BeachWorld c={c} />} start={K.rapid2 + 0.5} duration={1.0} />
      {opSnell > 0 && (
        <FormulaBox y={340} opacity={opSnell} scale={0.7 + 0.3 * clamp(sp(c, K.snell))} border={C.violet}>
          <Tex tex="n_1 \sin \theta_1 = n_2 \sin \theta_2" size={62} color={C.violet} glow={C.violet} />
        </FormulaBox>
      )}
      {opFermat > 0 && (
        <FormulaBox y={1120} opacity={opFermat} scale={0.75 + 0.25 * clamp(sp(c, K.fermat))} border={C.amber}>
          <span style={{fontFamily: MONO, fontSize: 44, fontWeight: 800, color: C.amber, letterSpacing: 3, whiteSpace: "nowrap"}}>
            PRINCIPI DE FERMAT · MÍNIM TEMPS
          </span>
        </FormulaBox>
      )}
    </AbsoluteFill>
  );
};

// ── BLOC 5 [~41-47,8s]: CTA (cor + segueix-me + cabra socorrista) i bucle platja→platja ──
const BlocCta: React.FC<{c: Cx}> = ({c}) => {
  const {t, K} = c;
  const a = win(t, K.like - 0.3, c.tEnd + 0.1, 0.3, 0.001);
  if (a <= 0) return null;
  const lp = prog(t, K.quan, c.tEnd, easeInOutCubic); // 0→1: zoom-out cap al fotograma 0
  const c0: Cx = {...c, t: 0, frame: 0}; // estat exacte del fotograma 0 (bucle perfecte)
  const flash = Math.sin(Math.PI * lp) * 0.4;
  return (
    <AbsoluteFill style={{opacity: a}}>
      {lp < 1 && (
        <AbsoluteFill style={{opacity: 1 - lp, transform: `scale(${lerp(1, 1.18, lp)})`}}>
          <BeachWorld c={c} />
          <AbsoluteFill style={{background: "rgba(4,6,10,0.45)", opacity: prog(t, K.volat, K.like + 0.4)}} />
          {t < K.quan && <CtaHeartAndFollow c={c} likeTime={K.like} followTime={K.segueix} />}
          {t < K.quan && <CabraMallorquina c={c} x={850} y={800} scale={0.9} state="speak" facing="left" delay={K.instint2} />}
        </AbsoluteFill>
      )}
      {lp > 0 && (
        <AbsoluteFill style={{opacity: lp}}>
          <BeachWorld c={c0} />
        </AbsoluteFill>
      )}
      {flash > 0 && <AbsoluteFill style={{background: "#fff", opacity: flash}} />}
    </AbsoluteFill>
  );
};

export const ReelSocorrista: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles, captionPosition, safeOverlay}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, FIXES, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  return (
    <ReelStage c={c} cues={cues} modeAt={modeAt} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={showSubtitles} captionPosition={captionPosition} safeOverlay={safeOverlay}>
      <BlocHook c={c} />
      <BlocTensio c={c} />
      <BlocGiro c={c} />
      <BlocClimax c={c} />
      <BlocCta c={c} />
    </ReelStage>
  );
};
