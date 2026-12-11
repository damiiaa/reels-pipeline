/**
 * LA CABRA MALLORQUINA — mascota i presentadora del canal (cartoon, vista frontal per parlar a càmera).
 * Pelatge crema amb pedaços marrons, banyes corbades, orelles que es mouen, barbeta, collar vermell
 * amb esquella. Expressions (mateix sistema que els personatges), lip-sync amb la veu, gestos amb
 * les peülles (IK) i accessoris (ulleres, punter, guix, birret). Estil "cartoon" o "neon" (per a MathScene).
 *
 *  - <Cabra>         : peça base (full/bust/face, gestures, expressions, speaking…).
 *  - <CabraExplica>  : la cabra explica la part matemàtica des d'una cantonada i assenyala el gràfic.
 *  - <CabraCTA>      : entra corrent, s'apropa a càmera fins a primer pla, parla, picada d'ullet + cor + SEGUEIX-ME.
 */
import React from "react";
import type {CabraGesture, Expression, Framing} from "./catalog";
import {ik, type ClockW, type Pt} from "./characters";
import {Face, blinkAt, exprAt, gazeAt, type ExprKey} from "./faces";
import {mouthAt} from "./talk";
import {H2, NEON, S, STORY_FONT, W2, clamp2, easeInOut2, easeOut2, lerp2, prog2, reactPulse, rnd, sp2, win2} from "./style";

type Pal = {
  fur: string; furShade: string; patch: string; muzzle: string; horn: string; hornRidge: string; hoof: string;
  inner: string; ink: string; collar: string; bell: string; eyeWhite: string; iris: string; mouth: string; glow?: string;
};

export const CABRA_PAL: Record<"cartoon" | "neon", Pal> = {
  cartoon: {
    fur: "#F3E8D4", furShade: "#DCCBAE", patch: "#7A4E2E", muzzle: "#FCF6EA", horn: "#4A4239", hornRidge: "#7A7064",
    hoof: "#2A2420", inner: "#E9A49B", ink: S.ink, collar: "#D7383E", bell: "#E2B13C", eyeWhite: "#FFFFFF", iris: "#D9A93A", mouth: S.mouth,
  },
  neon: {
    fur: "#0F1626", furShade: "#0B111E", patch: "#1D2744", muzzle: "#141D33", horn: "#1A1430", hornRidge: NEON.violet,
    hoof: "#0A0E18", inner: "#3A1D3A", ink: NEON.cyan, collar: NEON.coral, bell: NEON.amber, eyeWhite: "#E9FFFB", iris: NEON.amber, mouth: "#2A0E22", glow: NEON.cyan,
  },
};

const HY = -300;
type GD = {SW: number; WW: number; SY: number; BOT: number; shX: number; shY: number; upper: number; fore: number; armW: number; hoof: number; hipX: number; HIP: number; leg: number; legW: number; legs: boolean};
const gdims = (framing: Framing): GD =>
  framing === "full"
    ? {SW: 112, WW: 132, SY: -168, BOT: 96, shX: 90, shY: -140, upper: 104, fore: 98, armW: 42, hoof: 26, hipX: 56, HIP: 80, leg: 160, legW: 50, legs: true}
    : {SW: 205, WW: 245, SY: -165, BOT: 900, shX: 150, shY: -95, upper: 205, fore: 190, armW: 72, hoof: 44, hipX: 0, HIP: 700, leg: 0, legW: 0, legs: false};

type GPose = {hl: Pt; hr: Pt; headTilt: number; bob: number; jump: number; overR?: boolean; count?: number; sparkle?: boolean; chalk?: boolean};

/** Objectius de peülles per gest. Afegir un gest: id a `CABRA_GESTURES` + case aquí. */
export const gesturePose = (g: CabraGesture, t: number, d: GD, pointLocal?: Pt, count = 1): GPose => {
  const restY = d.shY + d.upper + d.fore - 30;
  const rest: GPose = {hl: [-d.shX - 18, restY + Math.sin(t * 1.4) * 5], hr: [d.shX + 18, restY - Math.sin(t * 1.4) * 5], headTilt: Math.sin(t * 1.1) * 3, bob: Math.sin(t * 2.4) * 3, jump: 0};
  const chest = d.SY + (d.legs ? 80 : 170);
  switch (g) {
    case "explain": {
      const a = Math.sin(t * 2.8);
      return {...rest, hr: [d.shX + d.upper * 0.95 + a * 14, chest - 20 + Math.sin(t * 2.1) * 18], hl: [-d.SW * 0.55, chest + 50 + a * 10], headTilt: Math.sin(t * 2.2) * 5};
    }
    case "point": {
      const target: Pt = pointLocal ?? [d.shX + 400, d.shY - 60];
      const dx = target[0] - d.shX;
      const dy = target[1] - d.shY;
      const m = Math.hypot(dx, dy) || 1;
      const reach = (d.upper + d.fore) * 1.25;
      return {...rest, hr: [d.shX + (dx / m) * Math.min(m, reach), d.shY + (dy / m) * Math.min(m, reach)], headTilt: dx > 0 ? 6 : -6};
    }
    case "count":
      return {...rest, hr: [d.shX + 60, HY + 40 + Math.sin(t * 3) * 8], count, headTilt: 4};
    case "thumbsUp":
      return {...rest, hr: [d.shX + 70, d.shY - 40 + Math.sin(t * 4) * 6], sparkle: true, headTilt: 6};
    case "facepalm":
      return {...rest, hr: [20, HY + 10], overR: true, headTilt: 8};
    case "shrug":
      return {...rest, hl: [-d.shX - d.upper, d.shY + 20], hr: [d.shX + d.upper, d.shY + 20], headTilt: Math.sin(t * 3) * 6};
    case "celebrate": {
      const j = Math.abs(Math.sin(t * 6.5));
      return {...rest, hl: [-d.shX - 60, HY - 120], hr: [d.shX + 60, HY - 120], jump: j * 40};
    }
    case "chalk":
      return {...rest, hr: [d.shX + d.upper + 40 + Math.cos(t * 7) * 26, d.shY - 30 + Math.sin(t * 9) * 18], chalk: true, headTilt: 8};
    case "wave":
      return {...rest, hr: [d.shX + 80 + Math.sin(t * 11) * 34, HY - 60], headTilt: 6};
    case "think":
      return {...rest, hr: [30, HY + 160], overR: true, headTilt: -8};
    default:
      return rest;
  }
};

export type GestureKey = {at: number; g: CabraGesture; count?: number};
const gestureAt = (t: number, keys: readonly GestureKey[] | undefined, fallback: CabraGesture): GestureKey => {
  if (!keys || !keys.length) return {at: 0, g: fallback};
  let cur: GestureKey = {at: 0, g: fallback};
  for (const k of keys) if (k.at <= t) cur = k;
  return cur;
};

/**
 * Expressions automàtiques: canvia de preset cada `every` s dins [from, until) (determinista).
 * Útil per a personatges i la cabra perquè la cara no quedi mai quieta.
 */
export const autoExpr = (from: number, until: number, palette: readonly Expression[] = ["happy", "neutral", "smug", "surprised", "mischief"], every = 1.8, seed = 0): ExprKey[] => {
  const out: ExprKey[] = [];
  let prev = -1;
  for (let at = from, i = 0; at < until; at += every * (0.8 + 0.4 * rnd(`ae${seed}:${i}`)), i++) {
    let idx = Math.floor(rnd(`ax${seed}:${i}`) * palette.length);
    if (idx === prev) idx = (idx + 1) % palette.length;
    prev = idx;
    out.push({at, e: palette[idx]});
  }
  return out;
};

export type CabraProps = {
  c: ClockW;
  framing?: Framing;
  /** "feet" (full per defecte) o "head" (bust/face per defecte): què indica (x,y). */
  anchor?: "feet" | "head";
  x?: number; y?: number; scale?: number;
  expression?: Expression; expr?: readonly ExprKey[];
  gesture?: CabraGesture; gestures?: readonly GestureKey[];
  /** Punt de la pantalla (px) que assenyala amb gesture "point" (i cap on mira). */
  pointAt?: {x: number; y: number};
  speaking?: boolean | readonly [number, number];
  reacts?: readonly number[];
  style?: "cartoon" | "neon";
  accessories?: ReadonlyArray<"glasses" | "pointer" | "mortarboard" | "chalk">;
  turn?: number;
  opacity?: number;
  from?: number; until?: number;
  enter?: "pop" | "rise" | "left" | "right" | "none";
  blur?: number;
};

export const Cabra: React.FC<CabraProps> = ({
  c, framing = "bust", anchor, x, y, scale, expression = "happy", expr, gesture = "idle", gestures, pointAt, speaking = false, reacts,
  style = "cartoon", accessories = [], turn = 0, opacity = 1, from = -1, until = Infinity, enter = "pop", blur = 0,
}) => {
  const t = c.t;
  const vis = win2(t, from, until, 0, 0.3);
  if (vis <= 0 || opacity <= 0) return null;
  const P = CABRA_PAL[style];
  const d = gdims(framing);
  const anc = anchor ?? (framing === "full" ? "feet" : "head");
  const sc = scale ?? (framing === "full" ? 1 : framing === "bust" ? 1.7 : 2.9);
  const px = x ?? W2 / 2;
  const feetY = d.HIP + d.leg + 20;
  const py = y ?? (anc === "feet" ? 1480 : 900);
  const anchorY = anc === "feet" ? feetY : HY;
  const ow = Math.max(2, 6.5 / sc);

  const e = from > 0 ? clamp2(sp2(c, from, {damping: 12, stiffness: 130})) : 1;
  const exitK = until < Infinity ? prog2(t, until - 0.3, until, easeInOut2) : 0;
  const enterT =
    enter === "rise" ? `translate(0px, ${(1 - e) * 700 + exitK * 700}px)` :
    enter === "left" ? `translate(${(e - 1) * 900}px, 0px)` :
    enter === "right" ? `translate(${(1 - e) * 900}px, 0px)` :
    enter === "pop" ? `scale(${0.55 + 0.45 * e})` : "";

  // punt objectiu en coordenades locals
  const toLocal = (q: {x: number; y: number}): Pt => [(q.x - px) / sc, (q.y - py) / sc + anchorY];
  const gk = gestureAt(t, gestures, gesture);
  const pose = gesturePose(gk.g, t, d, pointAt ? toLocal(pointAt) : undefined, gk.count ?? 1);
  const rp = reactPulse(t, reacts);

  const base = exprAt(t, expr, expression);
  const talkWin: [number, number] | null = speaking === true ? [-Infinity, Infinity] : Array.isArray(speaking) ? [speaking[0], speaking[1]] : null;
  const mouth = talkWin ? mouthAt(c.words, t, talkWin[0], talkWin[1]) : undefined;
  const blink = blinkAt(t, "cabra");
  let look = gazeAt(t, "cabra", 0.2);
  if (pointAt && (gk.g === "point" || gk.g === "chalk")) {
    const lp = toLocal(pointAt);
    const dx = lp[0];
    const dy = lp[1] - HY;
    const m = Math.hypot(dx, dy) || 1;
    look = {x: dx / m, y: dy / m};
  }
  look = {x: look.x + turn * 0.5, y: look.y};
  const talkOpen = mouth?.open ?? 0;
  const earFlick = Math.sin(t * 1.7) * 6 + (Math.sin(t * 0.37) > 0.92 ? Math.sin(t * 30) * 10 : 0) + rp * 18 + talkOpen * 4;
  const headTilt = pose.headTilt + rp * 5 * Math.sin(t * 28) + talkOpen * 2;

  const aL = ik([-d.shX, d.shY], pose.hl, d.upper, d.fore, -1);
  const aR = ik([d.shX, d.shY], pose.hr, d.upper, d.fore, 1);
  const st = {stroke: P.ink, strokeWidth: ow, strokeLinejoin: "round" as const, strokeLinecap: "round" as const};

  const limb = (s: Pt, el: Pt, h: Pt, w: number, key: string) => {
    const path = `M ${s[0]} ${s[1]} L ${el[0]} ${el[1]} L ${h[0]} ${h[1]}`;
    const ang = (Math.atan2(h[1] - el[1], h[0] - el[0]) * 180) / Math.PI;
    return (
      <g key={key}>
        <path d={path} fill="none" stroke={P.ink} strokeWidth={w + ow * 2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={P.fur} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        <g transform={`translate(${h[0]} ${h[1]}) rotate(${ang - 90})`}>
          <path d={`M ${-d.hoof} ${-d.hoof * 0.3} L ${d.hoof} ${-d.hoof * 0.3} L ${d.hoof * 0.9} ${d.hoof * 0.9} Q 0 ${d.hoof * 1.2} ${-d.hoof * 0.9} ${d.hoof * 0.9} Z`} fill={P.hoof} {...st} />
          <path d={`M 0 ${-d.hoof * 0.1} L 0 ${d.hoof * 1.05}`} stroke={P.glow ?? "#5A5048"} strokeWidth={ow * 0.8} />
        </g>
      </g>
    );
  };
  const armL = limb([-d.shX, d.shY], aL.e, aL.h, d.armW, "aL");
  const armR = (
    <g key="aR">
      {limb([d.shX, d.shY], aR.e, aR.h, d.armW, "aRl")}
      {accessories.includes("pointer") && pointAt ? (() => {
        const lp = toLocal(pointAt);
        const dx = lp[0] - aR.h[0];
        const dy = lp[1] - aR.h[1];
        const m = Math.hypot(dx, dy) || 1;
        const L = Math.min(m - 20, d.upper * 1.6);
        return <path d={`M ${aR.h[0]} ${aR.h[1]} l ${(dx / m) * L} ${(dy / m) * L}`} stroke={style === "neon" ? NEON.amber : "#8A5A3C"} strokeWidth={10} strokeLinecap="round" />;
      })() : null}
      {pose.chalk || accessories.includes("chalk") ? <rect x={aR.h[0] + 10} y={aR.h[1] - 40} width={16} height={46} rx={6} fill="#FFFFFF" {...st} strokeWidth={ow * 0.6} transform={`rotate(30 ${aR.h[0]} ${aR.h[1]})`} /> : null}
      {pose.count ? (
        <g transform={`translate(${aR.h[0] + 60} ${aR.h[1] - 70})`}>
          <circle r={48} fill={style === "neon" ? NEON.bg : "#FFFFFF"} {...st} />
          <text y={22} textAnchor="middle" fontFamily={STORY_FONT} fontWeight={800} fontSize={64} fill={style === "neon" ? NEON.amber : S.ink}>{pose.count}</text>
        </g>
      ) : null}
      {pose.sparkle ? (
        <g transform={`translate(${aR.h[0] + 50} ${aR.h[1] - 60}) rotate(${t * 90}) scale(${0.8 + 0.2 * Math.sin(t * 8)})`}>
          <path d="M 0 -36 L 9 -9 L 36 0 L 9 9 L 0 36 L -9 9 L -36 0 L -9 -9 Z" fill={NEON.amber} stroke={P.ink} strokeWidth={ow * 0.6} />
        </g>
      ) : null}
    </g>
  );

  const torso = `M ${-d.WW} ${d.BOT} C ${-d.WW - 10} ${d.SY + 120} ${-d.SW} ${d.SY + 30} ${-d.SW + 60} ${d.SY} L ${d.SW - 60} ${d.SY} C ${d.SW} ${d.SY + 30} ${d.WW + 10} ${d.SY + 120} ${d.WW} ${d.BOT} Z`;
  const kk = d.SW / 112;

  const legs = d.legs ? (
    <g>
      {([-1, 1] as const).map((side) => {
        const hip: Pt = [side * d.hipX, d.HIP];
        const foot: Pt = [side * (d.hipX + 6), feetY - 20 - (pose.jump > 0 ? 0 : 0)];
        return (
          <g key={side}>
            <path d={`M ${hip[0]} ${hip[1]} L ${foot[0]} ${foot[1] - 20}`} stroke={P.ink} strokeWidth={d.legW + ow * 2} strokeLinecap="round" />
            <path d={`M ${hip[0]} ${hip[1]} L ${foot[0]} ${foot[1] - 20}`} stroke={P.fur} strokeWidth={d.legW} strokeLinecap="round" />
            <path d={`M ${foot[0] - 30} ${foot[1] - 22} L ${foot[0] + 30} ${foot[1] - 22} L ${foot[0] + 32} ${foot[1] + 12} L ${foot[0] - 32} ${foot[1] + 12} Z`} fill={P.hoof} {...st} />
            <path d={`M ${foot[0]} ${foot[1] - 18} L ${foot[0]} ${foot[1] + 12}`} stroke={P.glow ?? "#5A5048"} strokeWidth={ow} />
          </g>
        );
      })}
      <path d={`M ${-d.WW + 20} ${d.BOT - 30} Q ${-d.WW - 40} ${d.BOT - 80} ${-d.WW - 30} ${d.BOT - 130}`} stroke={P.ink} strokeWidth={22 + ow * 2} fill="none" strokeLinecap="round" />
      <path d={`M ${-d.WW + 20} ${d.BOT - 30} Q ${-d.WW - 40} ${d.BOT - 80} ${-d.WW - 30} ${d.BOT - 130}`} stroke={P.fur} strokeWidth={22} fill="none" strokeLinecap="round" />
    </g>
  ) : null;

  const horn = (side: -1 | 1) => {
    const p = `M ${side * 46} -120 C ${side * 60} -230 ${side * 170} -262 ${side * 210} -190`;
    return (
      <g key={`h${side}`}>
        <path d={p} fill="none" stroke={P.ink} strokeWidth={38 + ow * 2} strokeLinecap="round" />
        <path d={p} fill="none" stroke={P.horn} strokeWidth={38} strokeLinecap="round" />
        {[0.25, 0.42, 0.58, 0.74].map((k, i) => {
          const x = lerp2(side * 52, side * 190, k);
          const yv = -150 - Math.sin(k * Math.PI) * 80;
          return <path key={i} d={`M ${x - side * 10} ${yv - 14} L ${x + side * 6} ${yv + 14}`} stroke={P.hornRidge} strokeWidth={ow * 0.9} strokeLinecap="round" />;
        })}
      </g>
    );
  };
  const ear = (side: -1 | 1) => (
    <g key={`e${side}`} transform={`rotate(${side * (12 + earFlick)} ${side * 100} -40)`}>
      <path d={`M ${side * 96} -56 C ${side * 150} -86 ${side * 214} -60 ${side * 226} -28 C ${side * 190} -8 ${side * 130} -10 ${side * 96} -18 Z`} fill={side === -1 ? P.patch : P.fur} {...st} />
      <path d={`M ${side * 110} -44 C ${side * 150} -62 ${side * 190} -50 ${side * 204} -32 C ${side * 170} -22 ${side * 136} -24 ${side * 110} -28 Z`} fill={P.inner} opacity={0.85} />
    </g>
  );
  const headPath = "M -122 -40 C -132 -128 -72 -158 0 -158 C 72 -158 132 -128 122 -40 C 116 28 88 78 66 120 C 44 160 -44 160 -66 120 C -88 78 -116 28 -122 -40 Z";

  const shakeX = rp * Math.sin(t * 34) * 5;
  const glowFilter = style === "neon" ? `drop-shadow(0 0 14px ${NEON.cyan}88)` : "drop-shadow(0 18px 24px rgba(0,0,0,0.35))";

  return (
    <div style={{position: "absolute", left: 0, top: 0, width: W2, height: H2, pointerEvents: "none", opacity: opacity * vis * (1 - exitK * (enter === "rise" ? 0 : 1)), filter: `${glowFilter}${blur > 0.3 ? ` blur(${blur}px)` : ""}`}}>
      <svg width={W2} height={H2} style={{position: "absolute", inset: 0, overflow: "visible", transform: enterT, transformOrigin: `${px}px ${py}px`}}>
        <g transform={`translate(${px + shakeX} ${py}) scale(${sc}) translate(0 ${-anchorY})`}>
          {d.legs ? <ellipse cx={0} cy={feetY - 8} rx={150} ry={22} fill="#000000" opacity={0.2 * (1 - pose.jump / 80)} /> : null}
          <g transform={`translate(0 ${pose.bob - pose.jump}) translate(0 ${feetY}) scale(${1 - rp * 0.05} ${1 + rp * 0.08}) translate(0 ${-feetY})`}>
            {legs}
            {/* cos */}
            <path d={torso} fill={P.fur} />
            <ellipse cx={0} cy={d.SY + 190 * kk} rx={d.SW * 0.55} ry={120 * kk} fill={P.muzzle} opacity={0.9} />
            <ellipse cx={d.SW * 0.5} cy={d.SY + 120 * kk} rx={60 * kk} ry={80 * kk} fill={P.patch} opacity={0.85} />
            <path d={torso} fill="none" {...st} />
            {/* collar + esquella */}
            <path d={`M ${-70 * kk} ${d.SY + 6} Q 0 ${d.SY + 50 * kk} ${70 * kk} ${d.SY + 6}`} fill="none" stroke={P.collar} strokeWidth={20 * Math.min(kk, 1.7)} strokeLinecap="round" />
            <g transform={`translate(0 ${d.SY + 44 * kk}) rotate(${Math.sin(t * 5) * 14 + rp * 20}) scale(${Math.min(kk, 1.7)})`}>
              <path d="M -24 0 L 24 0 L 30 46 L -30 46 Z" fill={P.bell} stroke={P.ink} strokeWidth={ow / Math.min(kk, 1.7)} />
              <circle cx={0} cy={50} r={8} fill={P.hoof} />
            </g>
            {pose.overR ? null : armR}
            {armL}
            {/* cap */}
            <g transform={`translate(0 ${HY}) rotate(${headTilt})`}>
              {horn(-1)}
              {horn(1)}
              {ear(-1)}
              {ear(1)}
              <path d={headPath} fill={P.fur} {...st} />
              <path d="M -110 -60 C -100 -120 -40 -100 -20 -60 C -30 -10 -80 10 -116 -10 Z" fill={P.patch} opacity={0.9} />
              <path d="M -26 -150 L -12 -186 L 2 -150 L 18 -180 L 28 -148 Z" fill={P.fur} {...st} />
              <ellipse cx={0} cy={92} rx={74} ry={52} fill={P.muzzle} stroke={P.ink} strokeWidth={ow * 0.7} />
              <ellipse cx={-22} cy={72} rx={9} ry={6} fill={P.hoof} />
              <ellipse cx={22} cy={72} rx={9} ry={6} fill={P.hoof} />
              <path d="M -18 152 Q -8 196 0 214 Q 8 196 18 152 Z" fill={P.furShade} {...st} />
              <g transform={`translate(${turn * 20} -26)`}>
                <Face
                  params={base} mouth={mouth} blink={blink} look={look} skin={P.fur} variant="goat" ink={P.ink}
                  eyeSpacing={56} eyeY={0} mouthY={128} eyeSize={1.18} eyeWhite={P.eyeWhite} iris={P.iris} mouthFill={P.mouth} strokeW={ow * 0.95}
                />
              </g>
              {accessories.includes("glasses") ? (
                <g transform={`translate(${turn * 20} -26)`} fill="none" stroke={P.ink} strokeWidth={ow * 1.2}>
                  <rect x={-98} y={-36} width={84} height={66} rx={20} fill="#FFFFFF" fillOpacity={0.12} />
                  <rect x={14} y={-36} width={84} height={66} rx={20} fill="#FFFFFF" fillOpacity={0.12} />
                  <path d="M -14 -6 Q 0 -16 14 -6" />
                </g>
              ) : null}
              {accessories.includes("mortarboard") ? (
                <g transform="translate(0 -170) rotate(-8)">
                  <path d="M -150 0 L 0 -50 L 150 0 L 0 50 Z" fill="#1E2230" {...st} />
                  <rect x={-70} y={10} width={140} height={44} fill="#1E2230" {...st} />
                  <path d={`M 0 0 L 120 ${30 + Math.sin(t * 3) * 6} L 124 ${80 + Math.sin(t * 3) * 8}`} stroke={NEON.amber} strokeWidth={6} fill="none" />
                </g>
              ) : null}
            </g>
            {pose.overR ? armR : null}
          </g>
        </g>
      </svg>
    </div>
  );
};

// ───────────────────────────── CABRA EXPLICA ─────────────────────────────
/**
 * La cabra explica des d'una cantonada inferior (no tapa el gràfic central). Entra pujant, parla amb
 * lip-sync durant [from, until), assenyala `pointAt` i reacciona als `reacts`. Gestos i expressions
 * automàtics si no se'n passen.
 */
export const CabraExplica: React.FC<{
  c: ClockW; from: number; until: number; side?: "left" | "right"; pointAt?: {x: number; y: number};
  gestures?: readonly GestureKey[]; expr?: readonly ExprKey[]; reacts?: readonly number[]; style?: "cartoon" | "neon";
  scale?: number; y?: number; accessories?: CabraProps["accessories"];
}> = ({c, from, until, side = "right", pointAt, gestures, expr, reacts, style = "cartoon", scale = 0.95, y = 1370, accessories = ["glasses"]}) => {
  if (c.t < from - 0.01 || c.t >= until + 0.01) return null;
  const autoG: GestureKey[] = [];
  if (!gestures) {
    const cycle: CabraGesture[] = pointAt ? ["explain", "point", "explain", "point", "think", "point"] : ["explain", "idle", "explain", "count", "explain", "think"];
    let n = 1;
    for (let at = from, i = 0; at < until; at += 2.2, i++) {
      const g = cycle[i % cycle.length];
      autoG.push({at, g, count: g === "count" ? n++ : undefined});
    }
  }
  const autoE = expr ?? autoExpr(from, until, ["happy", "smug", "neutral", "surprised", "mischief", "proud"], 1.7, 11);
  return (
    <Cabra
      c={c} framing="bust" x={side === "right" ? 860 : 220} y={y} scale={scale} turn={side === "right" ? -0.35 : 0.35}
      gestures={gestures ?? autoG} expr={autoE} pointAt={pointAt} speaking={[from, until]} reacts={reacts}
      style={style} accessories={accessories} from={from} until={until} enter="rise"
    />
  );
};

// ───────────────────────────── CTA ─────────────────────────────
/** Cor + botó SEGUEIX-ME (estil v2, sense neó forçat). */
export const FollowCTA: React.FC<{c: ClockW; likeTime: number; followTime: number; label?: string; y?: number}> = ({c, likeTime, followTime, label = "SEGUEIX-ME", y = 1330}) => {
  const t = c.t;
  const h = clamp2(sp2(c, likeTime, {damping: 9, stiffness: 180}));
  const f = clamp2(sp2(c, followTime, {damping: 12, stiffness: 160}));
  const beat = 1 + 0.08 * Math.max(0, Math.sin((t - likeTime) * 9)) * (t > likeTime ? 1 : 0);
  const pulse = t > followTime + 0.35 ? 1 + 0.05 * Math.sin((t - followTime) * 8) : 1;
  return (
    <>
      {t >= likeTime ? (
        <div style={{position: "absolute", left: 830, top: y - 170, transform: `translate(-50%,-50%) scale(${h * beat}) rotate(${(1 - h) * -40}deg)`}}>
          <svg width={200} height={190} viewBox="-130 -180 260 250" style={{overflow: "visible", filter: "drop-shadow(0 10px 22px rgba(255,42,133,0.55))"}}>
            <path d="M 0 60 C -10 50 -120 -10 -120 -80 C -120 -140 -60 -170 0 -110 C 60 -170 120 -140 120 -80 C 120 -10 10 50 0 60 Z" fill="#FF2A6D" stroke={S.ink} strokeWidth={10} />
            <path d="M -80 -100 C -70 -125 -45 -130 -30 -118" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.6} />
          </svg>
        </div>
      ) : null}
      {t >= followTime ? (
        <div style={{position: "absolute", left: 540, top: y, transform: `translate(-50%,-50%) scale(${f * pulse})`, padding: "26px 56px", borderRadius: 80,
          background: "linear-gradient(180deg,#FF4F7E,#E0245E)", border: `6px solid ${S.ink}`, boxShadow: "0 14px 40px rgba(224,36,94,0.5)",
          fontFamily: STORY_FONT, fontWeight: 800, fontSize: 64, color: "#FFFFFF", letterSpacing: 2, whiteSpace: "nowrap"}}>
          + {label}
        </div>
      ) : null}
    </>
  );
};

/**
 * CTA amb la cabra: entra corrent des del fons (petita, a salts), s'apropa vertiginosament a càmera
 * fins a primer pla (cap gran), parla a càmera amb lip-sync, saluda, picada d'ullet al cor i
 * assenyala el botó SEGUEIX-ME. `start` = inici del bloc CTA; `end` = final del vídeo.
 */
export const CabraCTA: React.FC<{
  c: ClockW; start: number; end: number; likeTime?: number; followTime?: number; label?: string; style?: "cartoon" | "neon";
}> = ({c, start, end, likeTime, followTime, label = "SEGUEIX-ME", style = "cartoon"}) => {
  const t = c.t;
  if (t < start) return null;
  const like = likeTime ?? start + 1.5;
  const follow = followTime ?? Math.max(like + 0.6, start + 2.2);
  const run = prog2(t, start, start + 0.7, easeOut2);
  const zoom = prog2(t, start + 0.55, start + 1.25, easeInOut2);
  const hop = run < 1 ? Math.abs(Math.sin((t - start) * 14)) * 60 * (1 - run) : 0;
  const scale = Math.exp(lerp2(Math.log(0.32), Math.log(2.45), zoom));
  const x = lerp2(lerp2(-150, 540, run), 540, zoom);
  const y = lerp2(1060, 820, zoom) - hop;
  const speed = zoom > 0 && zoom < 1 ? Math.sin(zoom * Math.PI) : 0;
  const gestures: GestureKey[] = [
    {at: start, g: "celebrate"},
    {at: start + 1.25, g: "wave"},
    {at: like, g: "thumbsUp"},
    {at: follow, g: "point"},
  ];
  const expr: ExprKey[] = [
    {at: start, e: "laugh"},
    {at: start + 1.25, e: "happy"},
    {at: like, e: "wink"},
    {at: like + 0.6, e: "mischief"},
    {at: follow, e: "laugh"},
    {at: follow + 0.8, e: "happy"},
  ];
  return (
    <>
      <Cabra
        c={c} framing="full" anchor="head" x={x} y={y} scale={scale} gestures={gestures} expr={expr}
        pointAt={{x: 540, y: 1330}} speaking={[start + 1.0, end + 1]} style={style} blur={speed * 6} reacts={[like, follow]}
      />
      <FollowCTA c={c} likeTime={like} followTime={follow} label={label} />
    </>
  );
};
