/**
 * Personatges cartoon v2 (SVG procedimental, cap asset extern ni anatomia fotorrealista).
 * Contorn gruixut, colors plans amb ombra simple, cap gran, ulls expressius, roba amb detalls.
 * Tot és funció determinista de `c.t`: parpelleig, mirada, respiració, gestos, lip-sync i expressions.
 *
 * Afegir un arquetip nou: id a `CHARACTER_KINDS` (catalog.ts) + entrada a `OUTFITS` (aquí).
 */
import React, {useId} from "react";
import type {BodyState, CharacterKind, Expression, Framing} from "./catalog";
import {Face, blinkAt, exprAt, gazeAt, type ExprKey, type FaceParams} from "./faces";
import {mouthAt, type MouthShape, type TalkWord} from "./talk";
import {H2, LAYOUT_V2, S, W2, clamp2, lerp2, reactPulse, shade, sp2, win2} from "./style";

export type ClockW = {t: number; fps: number; words?: readonly TalkWord[]};

// ───────────────────────────── ARMARI ─────────────────────────────
export type TopType = "hoodie" | "tshirt" | "shirt" | "coat" | "uniform" | "vest" | "chef" | "cardigan" | "jersey" | "dress" | "sweater" | "bomber";
export type HatType = "none" | "helmet" | "police" | "chef" | "cap" | "headband" | "beanie" | "military" | "aviator";
export type HairStyle = "short" | "messy" | "curly" | "long" | "bob" | "bun" | "ponytail" | "pigtails" | "bald" | "balding" | "buzz";
export type Accessory =
  | "glasses" | "sunglasses" | "mustache" | "beard" | "stethoscope" | "lanyard" | "whistle"
  | "necklace" | "headset" | "bowtie" | "tie" | "badge" | "pens" | "cane" | "earrings" | "neckerchief" | "cross";
export type Build = "adult" | "kid" | "elder";

export type Outfit = {
  top: TopType; topColor: string; innerColor?: string; accent?: string; sleeves: "long" | "short";
  bottom: "pants" | "shorts" | "skirt"; bottomColor: string; shoes: string;
  hat: HatType; hatColor?: string; hair: HairStyle; hairColor: string; skin: string;
  acc: Accessory[]; build: Build; number?: string;
};

const sk = S.skin;
const cl = S.cloth;
const hr = S.hair;

/** Arquetips. Cada camp es pot sobreescriure per instància amb la prop `outfit`. */
export const OUTFITS: Record<CharacterKind, Outfit> = {
  estudiant: {top: "hoodie", topColor: cl.navy, accent: S.cream, sleeves: "long", bottom: "pants", bottomColor: cl.denim, shoes: cl.white, hat: "none", hair: "short", hairColor: hr.brown, skin: sk.light, acc: [], build: "adult"},
  obrer: {top: "vest", topColor: cl.orange, innerColor: cl.gray, accent: "#E8F0F2", sleeves: "short", bottom: "pants", bottomColor: cl.denim, shoes: cl.brown, hat: "helmet", hatColor: cl.yellow, hair: "short", hairColor: hr.black, skin: sk.tan, acc: ["mustache"], build: "adult"},
  policia: {top: "uniform", topColor: cl.navy, innerColor: "#22305A", accent: "#E8C55A", sleeves: "long", bottom: "pants", bottomColor: "#1E2A4A", shoes: cl.black, hat: "police", hatColor: "#1E2A4A", hair: "short", hairColor: hr.black, skin: sk.medium, acc: ["tie", "badge"], build: "adult"},
  cientific: {top: "coat", topColor: cl.white, innerColor: cl.teal, sleeves: "long", bottom: "pants", bottomColor: cl.gray, shoes: cl.black, hat: "none", hair: "messy", hairColor: hr.gray, skin: sk.light, acc: ["glasses", "pens"], build: "adult"},
  enginyer: {top: "shirt", topColor: cl.blue, innerColor: cl.white, sleeves: "long", bottom: "pants", bottomColor: cl.khaki, shoes: cl.brown, hat: "helmet", hatColor: cl.white, hair: "short", hairColor: hr.chestnut, skin: sk.medium, acc: ["lanyard", "glasses"], build: "adult"},
  metge: {top: "coat", topColor: cl.white, innerColor: cl.teal, sleeves: "long", bottom: "pants", bottomColor: cl.teal, shoes: cl.white, hat: "none", hair: "bun", hairColor: hr.black, skin: sk.brown, acc: ["stethoscope", "pens"], build: "adult"},
  xef: {top: "chef", topColor: cl.white, accent: cl.red, sleeves: "long", bottom: "pants", bottomColor: cl.black, shoes: cl.black, hat: "chef", hair: "short", hairColor: hr.brown, skin: sk.light, acc: ["neckerchief", "mustache"], build: "adult"},
  avi: {top: "cardigan", topColor: cl.brown, innerColor: S.cream, sleeves: "long", bottom: "pants", bottomColor: cl.gray, shoes: cl.black, hat: "none", hair: "balding", hairColor: hr.white, skin: sk.light, acc: ["glasses", "mustache", "cane"], build: "elder"},
  avia: {top: "cardigan", topColor: cl.lilac, innerColor: S.cream, sleeves: "long", bottom: "skirt", bottomColor: cl.purple, shoes: cl.brown, hat: "none", hair: "bun", hairColor: hr.white, skin: sk.light, acc: ["glasses", "necklace"], build: "elder"},
  nen: {top: "tshirt", topColor: cl.yellow, accent: cl.red, sleeves: "short", bottom: "shorts", bottomColor: cl.blue, shoes: cl.red, hat: "none", hair: "messy", hairColor: hr.chestnut, skin: sk.medium, acc: [], build: "kid"},
  nena: {top: "dress", topColor: cl.pink, accent: S.cream, sleeves: "short", bottom: "skirt", bottomColor: cl.pink, shoes: cl.purple, hat: "none", hair: "pigtails", hairColor: hr.black, skin: sk.tan, acc: [], build: "kid"},
  esportista: {top: "jersey", topColor: cl.red, accent: cl.white, sleeves: "short", bottom: "shorts", bottomColor: cl.black, shoes: cl.white, hat: "headband", hatColor: cl.white, hair: "short", hairColor: hr.black, skin: sk.dark, acc: [], build: "adult", number: "10"},
  socorrista: {top: "tshirt", topColor: cl.red, accent: cl.yellow, sleeves: "short", bottom: "shorts", bottomColor: cl.yellow, shoes: cl.red, hat: "cap", hatColor: cl.red, hair: "short", hairColor: hr.blond, skin: sk.tan, acc: ["whistle", "cross", "sunglasses"], build: "adult"},
  home: {top: "shirt", topColor: cl.sky, innerColor: cl.white, sleeves: "long", bottom: "pants", bottomColor: cl.denim, shoes: cl.brown, hat: "none", hair: "short", hairColor: hr.brown, skin: sk.medium, acc: ["beard"], build: "adult"},
  dona: {top: "sweater", topColor: cl.green, accent: S.cream, sleeves: "long", bottom: "pants", bottomColor: cl.black, shoes: cl.black, hat: "none", hair: "long", hairColor: hr.chestnut, skin: sk.light, acc: ["earrings"], build: "adult"},
  militar: {top: "uniform", topColor: "#4E5D38", innerColor: "#394628", accent: "#E2C15A", sleeves: "long", bottom: "pants", bottomColor: "#3D4A2C", shoes: cl.black, hat: "military", hatColor: "#4E5D38", hair: "buzz", hairColor: hr.brown, skin: sk.medium, acc: ["headset", "badge", "mustache"], build: "adult"},
  pilot: {top: "bomber", topColor: "#6B4226", innerColor: "#F2E6D0", accent: "#F2E6D0", sleeves: "long", bottom: "pants", bottomColor: "#4A5138", shoes: cl.brown, hat: "aviator", hatColor: "#5C361D", hair: "short", hairColor: hr.chestnut, skin: sk.light, acc: ["neckerchief"], build: "adult"},
};

// ───────────────────────────── PROPORCIONS ─────────────────────────────
type Dims = {
  SW: number; WW: number; SY: number; BOT: number; round: number; shX: number; shY: number;
  upper: number; fore: number; armW: number; hand: number;
  hipX: number; HIP: number; thigh: number; shin: number; legW: number; legs: boolean;
};
const HY = -290; // centre del cap
const dimsFor = (framing: Framing, build: Build): Dims => {
  const kid = build === "kid";
  if (framing === "full") {
    return kid
      ? {SW: 96, WW: 86, SY: -158, BOT: 60, round: 38, shX: 78, shY: -138, upper: 92, fore: 86, armW: 38, hand: 24, hipX: 40, HIP: 50, thigh: 105, shin: 100, legW: 44, legs: true}
      : {SW: 122, WW: 102, SY: -152, BOT: 118, round: 44, shX: 102, shY: -128, upper: 128, fore: 118, armW: 44, hand: 27, hipX: 50, HIP: 110, thigh: 150, shin: 146, legW: 52, legs: true};
  }
  const sw = kid ? 175 : 218;
  return {SW: sw, WW: sw + 20, SY: -150, BOT: 900, round: 115, shX: sw - 55, shY: -80, upper: kid ? 200 : 235, fore: kid ? 185 : 215, armW: kid ? 66 : 78, hand: kid ? 40 : 46, hipX: 0, HIP: 700, thigh: 0, shin: 0, legW: 0, legs: false};
};

// ───────────────────────────── POSES (IK) ─────────────────────────────
export type Pt = [number, number];
type Pose = {
  hl: Pt; hr: Pt; lean: number; headTilt: number; headDy: number; bob: number; shake: number;
  footL: Pt; footR: Pt; overL?: boolean; overR?: boolean; handR?: "open" | "point" | "fist"; handL?: "open" | "point" | "fist";
  sitDrop?: number; lookDown?: number;
};

/** Objectius de mans/peus per estat. Afegir un estat: id a `BODY_STATES` + case aquí. */
export const poseFor = (state: BodyState, t: number, d: Dims, seed = 0): Pose => {
  const s1 = Math.sin(t * 1.3 + seed);
  const legY = d.HIP + d.thigh + d.shin;
  const rest: Pose = {
    hl: [-d.shX - 22, d.shY + d.upper + d.fore - 12 + s1 * 4],
    hr: [d.shX + 22, d.shY + d.upper + d.fore - 12 - s1 * 4],
    lean: 0, headTilt: Math.sin(t * 0.9 + seed) * 2.2, headDy: 0, bob: Math.sin(t * 2.2 + seed) * 2.5, shake: 0,
    footL: [-d.hipX - 6, legY], footR: [d.hipX + 6, legY],
  };
  const chestY = d.SY + (d.legs ? 95 : 190);
  switch (state) {
    case "speak": {
      const a = Math.sin(t * 3.1 + seed);
      const b = Math.sin(t * 2.6 + seed + 1.7);
      return {...rest, hl: [-d.SW * 0.75 + a * 22, chestY + 30 + b * 26], hr: [d.SW * 0.75 - b * 22, chestY + 20 + a * 26], headTilt: Math.sin(t * 2.4) * 3.5};
    }
    case "walk": {
      const ph = t * 6.2;
      return {
        ...rest,
        hl: [-d.shX - 18 + Math.sin(ph) * 26, rest.hl[1] - 10], hr: [d.shX + 18 - Math.sin(ph) * 26, rest.hr[1] - 10],
        footL: [-d.hipX - 4, legY - Math.max(0, Math.sin(ph)) * 34], footR: [d.hipX + 4, legY - Math.max(0, -Math.sin(ph)) * 34],
        bob: Math.abs(Math.sin(ph)) * -10, lean: 2,
      };
    }
    case "point":
      return {...rest, hr: [d.shX + d.upper + d.fore - 10, d.shY - 30 + Math.sin(t * 2) * 6], handR: "point", headTilt: 4};
    case "wave":
      return {...rest, hr: [d.shX + 70 + Math.sin(t * 11) * 34, d.shY - d.upper - d.fore * 0.6], headTilt: 5};
    case "think":
      return {...rest, hr: [26, HY + 128], overR: true, handR: "fist", hl: [d.SW * 0.25, chestY + 70], headTilt: -7};
    case "shrug":
      return {...rest, hl: [-d.shX - d.upper * 0.9, d.shY + 30], hr: [d.shX + d.upper * 0.9, d.shY + 30], headDy: 10, headTilt: Math.sin(t * 3) * 3};
    case "facepalm":
      return {...rest, hr: [16, HY - 4], overR: true, headTilt: 7, headDy: 8};
    case "celebrate": {
      const j = Math.abs(Math.sin(t * 6));
      return {...rest, hl: [-d.shX - 60, HY - 150 + j * 20], hr: [d.shX + 60, HY - 150 + j * 20], bob: -j * 34, handL: "fist", handR: "fist"};
    }
    case "type": {
      const k = d.legs ? 0 : 1;
      return {...rest, hl: [-d.SW * 0.42, chestY + 120 + k * 80 + Math.sin(t * 19) * 7], hr: [d.SW * 0.42, chestY + 120 + k * 80 + Math.sin(t * 17 + 1) * 7], headTilt: 0, lookDown: 0.55};
    }
    case "sit":
      return {...rest, sitDrop: d.thigh * 0.8, footL: [-d.hipX - 40, legY], footR: [d.hipX + 40, legY], hl: [-d.SW * 0.55, d.HIP + 30], hr: [d.SW * 0.55, d.HIP + 30]};
    case "lookPhone":
      return {...rest, hr: [d.SW * 0.25, chestY + 25], hl: [-d.SW * 0.05, chestY + 50], handR: "fist", headTilt: -4, lookDown: 0.8};
    case "panic": {
      const a = Math.sin(t * 14);
      return {...rest, hl: [-d.shX - 50, HY - 30 + a * 22], hr: [d.shX + 50, HY - 30 - a * 22], shake: 5, headTilt: a * 4};
    }
    case "cross":
      return {...rest, hl: [d.SW * 0.42, chestY + 60], hr: [-d.SW * 0.42, chestY + 72], handL: "fist", handR: "fist", headTilt: -3};
    case "swim": {
      const a = t * 4.2;
      return {...rest, hl: [-d.shX - 40 + Math.cos(a) * 40, d.shY - Math.sin(a) * d.upper], hr: [d.shX + 40 - Math.cos(a) * 40, d.shY + Math.sin(a) * d.upper], bob: Math.sin(a * 2) * 8};
    }
    case "drown": {
      const a = Math.sin(t * 8);
      return {...rest, hl: [-d.shX - 30, HY - 170 + a * 26], hr: [d.shX + 30, HY - 170 - a * 26], headTilt: -12, headDy: 18, bob: Math.sin(t * 5) * 12};
    }
    default:
      return rest;
  }
};

/** IK de 2 ossos: retorna el colze. Si l'objectiu és massa lluny, estira (cartoon). */
export const ik = (s: Pt, target: Pt, a: number, b: number, side: -1 | 1): {e: Pt; h: Pt} => {
  const dx = target[0] - s[0];
  const dy = target[1] - s[1];
  let dist = Math.hypot(dx, dy);
  let la = a;
  let lb = b;
  if (dist > a + b) {
    const k = dist / (a + b);
    la *= k; lb *= k;
  }
  dist = Math.max(Math.abs(la - lb) + 1, Math.min(dist, la + lb - 0.01));
  const base = Math.atan2(dy, dx);
  const cosA = clamp2((la * la + dist * dist - lb * lb) / (2 * la * dist), -1, 1);
  const alpha = Math.acos(cosA);
  const c1: Pt = [s[0] + la * Math.cos(base + alpha), s[1] + la * Math.sin(base + alpha)];
  const c2: Pt = [s[0] + la * Math.cos(base - alpha), s[1] + la * Math.sin(base - alpha)];
  // colze cap enfora (lluny de la línia mitjana) i, en empat, avall
  const score = (p: Pt) => p[0] * side * 1.0 + p[1] * 0.25;
  return {e: score(c1) >= score(c2) ? c1 : c2, h: target};
};

// ───────────────────────────── PECES ─────────────────────────────
const Limb: React.FC<{s: Pt; e: Pt; h: Pt; w: number; skin: string; sleeve: string; long: boolean; ow: number; shorts?: boolean}> = ({s, e, h, w, skin, sleeve, long, ow}) => {
  const cuff: Pt = long ? [lerp2(e[0], h[0], 0.82), lerp2(e[1], h[1], 0.82)] : [lerp2(s[0], e[0], 0.62), lerp2(s[1], e[1], 0.62)];
  const full = `M ${s[0]} ${s[1]} L ${e[0]} ${e[1]} L ${h[0]} ${h[1]}`;
  const sl = long ? `M ${s[0]} ${s[1]} L ${e[0]} ${e[1]} L ${cuff[0]} ${cuff[1]}` : `M ${s[0]} ${s[1]} L ${cuff[0]} ${cuff[1]}`;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={full} stroke={S.ink} strokeWidth={w * 0.86 + ow * 2} />
      <path d={full} stroke={skin} strokeWidth={w * 0.86} />
      <path d={sl} stroke={S.ink} strokeWidth={w + ow * 2} />
      <path d={sl} stroke={sleeve} strokeWidth={w} />
    </g>
  );
};

const Hand: React.FC<{p: Pt; from: Pt; r: number; skin: string; ow: number; kind?: "open" | "point" | "fist"}> = ({p, from, r, skin, ow, kind = "open"}) => {
  const ang = (Math.atan2(p[1] - from[1], p[0] - from[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${p[0]} ${p[1]}) rotate(${ang})`}>
      {kind === "point" ? (
        <rect x={r * 0.4} y={-r * 0.32} width={r * 1.5} height={r * 0.62} rx={r * 0.31} fill={skin} stroke={S.ink} strokeWidth={ow} />
      ) : null}
      {kind === "open" ? (
        <>
          {[-0.55, -0.18, 0.18, 0.55].map((k, i) => (
            <rect key={i} x={r * 0.35} y={k * r - r * 0.17} width={r * 0.95} height={r * 0.36} rx={r * 0.18} fill={skin} stroke={S.ink} strokeWidth={ow * 0.8} />
          ))}
        </>
      ) : null}
      <circle r={r} fill={skin} stroke={S.ink} strokeWidth={ow} />
      <ellipse cx={r * 0.15} cy={-r * 0.85} rx={r * 0.32} ry={r * 0.5} fill={skin} stroke={S.ink} strokeWidth={ow * 0.8} transform={`rotate(-30 ${r * 0.15} ${-r * 0.85})`} />
    </g>
  );
};

const torsoPath = (sw: number, ww: number, top: number, bot: number, r: number): string =>
  `M ${-ww} ${bot} L ${-sw} ${top + r} C ${-sw} ${top + r * 0.35} ${-sw + r * 0.45} ${top} ${-sw + r} ${top} L ${sw - r} ${top} C ${sw - r * 0.45} ${top} ${sw} ${top + r * 0.35} ${sw} ${top + r} L ${ww} ${bot} Z`;

/** Cabell: capa del darrere (abans del cap) i capa frontal. Coordenades del cap (0,0 = centre). */
const HairBack: React.FC<{style: HairStyle; color: string; ow: number}> = ({style, color, ow}) => {
  const st = {fill: color, stroke: S.ink, strokeWidth: ow};
  if (style === "long") return <path d="M -128 -30 C -150 90 -140 210 -112 262 L 112 262 C 140 210 150 90 128 -30 Z" {...st} />;
  if (style === "bob") return <path d="M -132 -30 C -146 40 -138 100 -116 122 L 116 122 C 138 100 146 40 132 -30 Z" {...st} />;
  if (style === "curly")
    return <g>{Array.from({length: 11}, (_, i) => { const a = Math.PI * (0.95 + (i / 10) * 1.1); return <circle key={i} cx={Math.cos(a) * 118} cy={Math.sin(a) * 112 - 6} r={40} {...st} />; })}</g>;
  if (style === "ponytail") return <path d="M 90 -60 C 190 -40 200 90 150 170 C 150 90 130 10 80 -20 Z" {...st} />;
  if (style === "pigtails")
    return (
      <g>
        <path d="M -110 -20 C -200 0 -200 120 -160 170 C -150 100 -130 40 -96 20 Z" {...st} />
        <path d="M 110 -20 C 200 0 200 120 160 170 C 150 100 130 40 96 20 Z" {...st} />
      </g>
    );
  if (style === "bun") return <circle cx={0} cy={-128} r={46} {...st} />;
  return null;
};

const HairFront: React.FC<{style: HairStyle; color: string; ow: number}> = ({style, color, ow}) => {
  const st = {fill: color, stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const};
  const cap = "M -124 6 C -134 -78 -78 -130 0 -130 C 78 -130 134 -78 124 6 C 112 -24 94 -42 64 -50 C 30 -34 -30 -40 -64 -56 C -94 -42 -114 -18 -124 6 Z";
  switch (style) {
    case "short":
      return <path d={cap} {...st} />;
    case "messy":
      return (
        <g>
          <path d="M -70 -110 L -60 -150 L -30 -122 L -5 -160 L 20 -124 L 52 -152 L 62 -112 Z" {...st} />
          <path d={cap} {...st} />
        </g>
      );
    case "curly":
      return <path d="M -120 -10 C -130 -80 -80 -126 0 -126 C 80 -126 130 -80 120 -10 C 100 -40 60 -60 0 -56 C -60 -60 -100 -40 -120 -10 Z" {...st} />;
    case "long":
    case "bob":
    case "ponytail":
    case "pigtails":
      return <path d="M -126 20 C -136 -80 -80 -130 0 -130 C 80 -130 136 -80 126 20 C 110 -30 70 -60 6 -62 L 0 -40 L -8 -62 C -70 -60 -110 -30 -126 20 Z" {...st} />;
    case "bun":
      return <path d="M -122 0 C -130 -80 -76 -124 0 -124 C 76 -124 130 -80 122 0 C 100 -50 60 -66 0 -66 C -60 -66 -100 -50 -122 0 Z" {...st} />;
    case "balding":
      return (
        <g>
          <path d="M -124 10 C -132 -30 -120 -60 -100 -70 C -96 -40 -100 -10 -112 20 Z" {...st} />
          <path d="M 124 10 C 132 -30 120 -60 100 -70 C 96 -40 100 -10 112 20 Z" {...st} />
        </g>
      );
    case "buzz":
      return <path d="M -120 -14 C -120 -94 -62 -124 0 -124 C 62 -124 120 -94 120 -14 C 92 -64 -92 -64 -120 -14 Z" {...st} opacity={0.92} />;
    default:
      return null;
  }
};

const Hat: React.FC<{hat: HatType; color: string; accent: string; ow: number}> = ({hat, color, accent, ow}) => {
  const st = {stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const};
  switch (hat) {
    case "helmet":
      return (
        <g>
          <path d="M -132 -36 C -134 -150 134 -150 132 -36 Z" fill={color} {...st} />
          <path d="M -14 -146 L 14 -146 L 14 -36 L -14 -36 Z" fill={shade(color, 0.12)} {...st} strokeWidth={ow * 0.7} />
          <ellipse cx={0} cy={-36} rx={158} ry={20} fill={shade(color, 0.08)} {...st} />
          <path d="M -90 -110 C -70 -128 -40 -136 -20 -138" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" opacity={0.45} fill="none" />
        </g>
      );
    case "police":
      return (
        <g>
          <path d="M -112 -54 L -142 -128 C -60 -160 60 -160 142 -128 L 112 -54 Z" fill={color} {...st} />
          <rect x={-114} y={-70} width={228} height={20} fill={S.cloth.black} {...st} strokeWidth={ow * 0.7} />
          <path d="M -120 -50 Q 0 -16 120 -50 Q 0 -34 -120 -50 Z" fill={S.cloth.black} {...st} />
          <path d="M 0 -128 l 9 18 20 3 -14 14 3 20 -18 -9 -18 9 3 -20 -14 -14 20 -3 Z" fill={accent} {...st} strokeWidth={ow * 0.6} />
        </g>
      );
    case "chef":
      return (
        <g>
          <circle cx={-62} cy={-150} r={56} fill={S.white} {...st} />
          <circle cx={62} cy={-150} r={56} fill={S.white} {...st} />
          <circle cx={0} cy={-182} r={64} fill={S.white} {...st} />
          <rect x={-104} y={-122} width={208} height={66} rx={10} fill={S.white} {...st} />
          <path d="M -60 -112 L -60 -66 M 0 -112 L 0 -66 M 60 -112 L 60 -66" stroke="#D8D8D8" strokeWidth={5} />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M -124 -44 C -126 -142 126 -142 124 -44 Z" fill={color} {...st} />
          <path d="M -128 -44 Q 0 -12 128 -44 Q 120 -18 0 -4 Q -120 -18 -128 -44 Z" fill={shade(color, 0.18)} {...st} />
          <circle cx={0} cy={-132} r={10} fill={shade(color, 0.2)} {...st} strokeWidth={ow * 0.6} />
          <path d="M -20 -100 l 40 0 M 0 -120 l 0 40" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
        </g>
      );
    case "headband":
      return <path d="M -122 -62 Q 0 -88 122 -62 L 120 -34 Q 0 -60 -120 -34 Z" fill={color} {...st} />;
    case "beanie":
      return (
        <g>
          <path d="M -126 -40 C -130 -170 130 -170 126 -40 Z" fill={color} {...st} />
          <rect x={-130} y={-64} width={260} height={38} rx={14} fill={shade(color, 0.15)} {...st} />
          <circle cx={0} cy={-156} r={22} fill={shade(color, -0.3)} {...st} />
        </g>
      );
    case "military":
      return (
        <g>
          <path d="M -112 -52 L -144 -132 C -58 -164 58 -164 144 -132 L 112 -52 Z" fill={color} {...st} />
          <rect x={-114} y={-72} width={228} height={22} fill="#2A321F" {...st} strokeWidth={ow * 0.7} />
          <path d="M -122 -50 Q 0 -14 122 -50 Q 0 -32 -122 -50 Z" fill="#1F241A" {...st} />
          <path d="M -34 -102 L 34 -102 M 0 -122 L 10 -100 L -10 -100 Z" stroke={accent} strokeWidth={ow * 0.7} fill={accent} />
          <circle cx={0} cy={-106} r={14} fill={accent} {...st} strokeWidth={ow * 0.6} />
        </g>
      );
    case "aviator":
      return (
        <g>
          <path d="M -128 -20 C -136 -142 136 -142 128 -20 L 132 34 Q 112 52 96 24 L 96 -42 C 62 -76 -62 -76 -96 -42 L -96 24 Q -112 52 -132 34 Z" fill={color} {...st} />
          <path d="M -124 -68 Q 0 -92 124 -68" fill="none" stroke="#3B2314" strokeWidth={ow * 1.4} />
          {/* Ulleres de vol pujades al front */}
          <rect x={-94} y={-108} width={78} height={54} rx={22} fill="#8FA8B8" {...st} />
          <rect x={16} y={-108} width={78} height={54} rx={22} fill="#8FA8B8" {...st} />
          <rect x={-16} y={-88} width={32} height={14} rx={6} fill="#3B2314" {...st} strokeWidth={ow * 0.6} />
          <path d="M -78 -94 L -60 -78 M 32 -94 L 50 -78" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.65} />
        </g>
      );
    default:
      return null;
  }
};

// ───────────────────────────── TORS + ROBA ─────────────────────────────
const Top: React.FC<{o: Outfit; d: Dims; ow: number; clipId: string}> = ({o, d, ow, clipId}) => {
  const {SW, WW, SY, BOT, round} = d;
  const path = torsoPath(SW, WW, SY, BOT, round);
  const k = SW / 122; // escala dels detalls (bust ≈ 1,8)
  const neckY = SY + 4;
  const inner = o.innerColor ?? shade(o.topColor, 0.25);
  const accent = o.accent ?? S.white;
  const st = {stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const};
  const details: React.ReactNode[] = [];
  const col = (w: number, depth: number) => `M ${-w} ${neckY} Q 0 ${neckY + depth} ${w} ${neckY}`;
  switch (o.top) {
    case "hoodie":
      details.push(
        <path key="hood" d={`M ${-62 * k} ${neckY - 6} C ${-80 * k} ${neckY + 40 * k} ${80 * k} ${neckY + 40 * k} ${62 * k} ${neckY - 6} C ${40 * k} ${neckY + 12 * k} ${-40 * k} ${neckY + 12 * k} ${-62 * k} ${neckY - 6} Z`} fill={shade(o.topColor, 0.22)} {...st} />,
        <path key="s1" d={`M ${-18 * k} ${neckY + 22 * k} L ${-22 * k} ${neckY + 120 * k}`} stroke={accent} strokeWidth={9 * Math.min(k, 1.6)} strokeLinecap="round" />,
        <path key="s2" d={`M ${18 * k} ${neckY + 22 * k} L ${22 * k} ${neckY + 120 * k}`} stroke={accent} strokeWidth={9 * Math.min(k, 1.6)} strokeLinecap="round" />,
        <path key="pk" d={`M ${-60 * k} ${SY + 210 * k} L ${60 * k} ${SY + 210 * k} L ${70 * k} ${SY + 260 * k} L ${-70 * k} ${SY + 260 * k} Z`} fill={shade(o.topColor, 0.1)} {...st} strokeWidth={ow * 0.7} />,
      );
      break;
    case "tshirt":
    case "jersey":
    case "sweater":
      details.push(<path key="c" d={col(40 * k, 34 * k)} fill="none" stroke={shade(o.topColor, 0.3)} strokeWidth={10 * Math.min(k, 1.6)} strokeLinecap="round" />);
      if (o.top === "jersey") {
        details.push(
          <text key="n" x={0} y={SY + 150 * k} textAnchor="middle" fontFamily="Poppins, Inter, sans-serif" fontWeight={800} fontSize={86 * k} fill={accent} stroke={S.ink} strokeWidth={ow * 0.6}>{o.number ?? "10"}</text>,
          <rect key="st1" x={-SW} y={SY} width={18 * k} height={BOT - SY} fill={accent} />,
          <rect key="st2" x={SW - 18 * k} y={SY} width={18 * k} height={BOT - SY} fill={accent} />,
        );
      }
      if (o.top === "sweater") details.push(<path key="rib" d={`M ${-WW} ${BOT - 18 * k} L ${WW} ${BOT - 18 * k}`} stroke={shade(o.topColor, 0.2)} strokeWidth={8} />);
      break;
    case "shirt":
    case "uniform":
      details.push(
        <path key="pl" d={`M 0 ${neckY + 30 * k} L 0 ${BOT}`} stroke={shade(o.topColor, 0.25)} strokeWidth={ow} />,
        ...[70, 120, 170, 220].map((y) => <circle key={`b${y}`} cx={0} cy={SY + y * k} r={5 * k} fill={shade(o.topColor, 0.35)} />),
        <path key="cl" d={`M ${-44 * k} ${neckY - 4} L ${-6 * k} ${neckY + 40 * k} L ${-34 * k} ${neckY + 40 * k} Z M ${44 * k} ${neckY - 4} L ${6 * k} ${neckY + 40 * k} L ${34 * k} ${neckY + 40 * k} Z`} fill={o.top === "uniform" ? shade(o.topColor, 0.1) : inner} {...st} />,
      );
      if (o.top === "uniform") {
        details.push(
          <rect key="p1" x={-90 * k} y={SY + 80 * k} width={52 * k} height={40 * k} rx={6} fill={shade(o.topColor, 0.15)} {...st} strokeWidth={ow * 0.7} />,
          <rect key="p2" x={38 * k} y={SY + 80 * k} width={52 * k} height={40 * k} rx={6} fill={shade(o.topColor, 0.15)} {...st} strokeWidth={ow * 0.7} />,
          <rect key="ep1" x={-SW + 10 * k} y={SY + 6} width={60 * k} height={16 * k} rx={6} fill={shade(o.topColor, 0.3)} />,
          <rect key="ep2" x={SW - 70 * k} y={SY + 6} width={60 * k} height={16 * k} rx={6} fill={shade(o.topColor, 0.3)} />,
        );
      }
      break;
    case "coat":
      details.push(
        <path key="in" d={`M ${-50 * k} ${neckY - 2} L 0 ${SY + 150 * k} L ${50 * k} ${neckY - 2} Z`} fill={inner} {...st} />,
        <path key="l1" d={`M ${-50 * k} ${neckY - 2} L ${-74 * k} ${SY + 70 * k} L ${-10 * k} ${SY + 170 * k}`} fill="none" {...st} />,
        <path key="l2" d={`M ${50 * k} ${neckY - 2} L ${74 * k} ${SY + 70 * k} L ${10 * k} ${SY + 170 * k}`} fill="none" {...st} />,
        <path key="mid" d={`M 0 ${SY + 150 * k} L 0 ${BOT}`} stroke={S.ink} strokeWidth={ow * 0.8} />,
        <rect key="pk" x={-96 * k} y={SY + 110 * k} width={50 * k} height={46 * k} rx={5} fill={shade(o.topColor, 0.06)} {...st} strokeWidth={ow * 0.7} />,
      );
      break;
    case "vest":
      details.push(
        <path key="c" d={col(40 * k, 30 * k)} fill="none" stroke={shade(inner, 0.3)} strokeWidth={9 * Math.min(k, 1.6)} />,
        <path key="vl" d={`M ${-SW + 26 * k} ${SY + 10} L ${-46 * k} ${SY + 10} L ${-22 * k} ${BOT} L ${-WW} ${BOT} Z`} fill={o.topColor} {...st} />,
        <path key="vr" d={`M ${SW - 26 * k} ${SY + 10} L ${46 * k} ${SY + 10} L ${22 * k} ${BOT} L ${WW} ${BOT} Z`} fill={o.topColor} {...st} />,
        <rect key="r1" x={-WW} y={SY + 150 * k} width={WW * 2} height={22 * k} fill={accent} opacity={0.95} />,
        <rect key="r2" x={-WW} y={SY + 205 * k} width={WW * 2} height={22 * k} fill={accent} opacity={0.95} />,
      );
      break;
    case "chef":
      details.push(
        <path key="fl" d={`M ${-30 * k} ${neckY} L ${40 * k} ${neckY + 30 * k} L ${40 * k} ${BOT}`} fill="none" {...st} />,
        ...[70, 125, 180].flatMap((y) => [
          <circle key={`a${y}`} cx={-12 * k} cy={SY + y * k} r={7 * k} fill={S.cloth.lightGray} stroke={S.ink} strokeWidth={ow * 0.5} />,
          <circle key={`b${y}`} cx={64 * k} cy={SY + y * k} r={7 * k} fill={S.cloth.lightGray} stroke={S.ink} strokeWidth={ow * 0.5} />,
        ]),
      );
      break;
    case "cardigan":
      details.push(
        <path key="in" d={`M ${-42 * k} ${neckY} L 0 ${SY + 170 * k} L ${42 * k} ${neckY} Z`} fill={inner} {...st} />,
        ...[180, 220, 260].map((y) => <circle key={y} cx={10 * k} cy={SY + y * k} r={6 * k} fill={shade(o.topColor, 0.4)} />),
        <path key="m" d={`M 0 ${SY + 170 * k} L 0 ${BOT}`} stroke={shade(o.topColor, 0.35)} strokeWidth={ow} />,
      );
      break;
    case "dress":
      details.push(
        <path key="c" d={col(46 * k, 30 * k)} fill="none" stroke={accent} strokeWidth={12 * Math.min(k, 1.6)} strokeLinecap="round" />,
        <path key="w" d={`M ${-WW} ${SY + 190 * k} L ${WW} ${SY + 190 * k}`} stroke={shade(o.topColor, 0.2)} strokeWidth={14 * Math.min(k, 1.6)} />,
      );
      break;
    case "bomber":
      details.push(
        <path key="fur" d={`M ${-78 * k} ${neckY - 6} C ${-94 * k} ${neckY + 52 * k} ${-24 * k} ${neckY + 64 * k} 0 ${neckY + 40 * k} C ${24 * k} ${neckY + 64 * k} ${94 * k} ${neckY + 52 * k} ${78 * k} ${neckY - 6} Z`} fill={inner} {...st} />,
        <path key="zip" d={`M 0 ${neckY + 40 * k} L 0 ${BOT}`} stroke="#D8C098" strokeWidth={ow * 0.9} strokeDasharray="10 8" />,
        <rect key="bp1" x={-92 * k} y={SY + 130 * k} width={54 * k} height={46 * k} rx={8} fill={shade(o.topColor, 0.15)} {...st} strokeWidth={ow * 0.7} />,
        <rect key="bp2" x={38 * k} y={SY + 130 * k} width={54 * k} height={46 * k} rx={8} fill={shade(o.topColor, 0.15)} {...st} strokeWidth={ow * 0.7} />,
      );
      break;
    default:
      break;
  }
  return (
    <g>
      <defs><clipPath id={clipId}><path d={path} /></clipPath></defs>
      <path d={path} fill={o.topColor} />
      <g clipPath={`url(#${clipId})`}>
        {details}
        <rect x={SW * 0.38} y={SY - 10} width={SW} height={BOT - SY + 20} fill="#000000" opacity={0.1} />
      </g>
      <path d={path} fill="none" {...st} />
    </g>
  );
};

const Accessories: React.FC<{o: Outfit; d: Dims; ow: number; layer: "torso" | "head"}> = ({o, d, ow, layer}) => {
  const k = d.SW / 122;
  const st = {stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const, strokeLinecap: "round" as const};
  const out: React.ReactNode[] = [];
  const has = (a: Accessory) => o.acc.includes(a);
  const SY = d.SY;
  if (layer === "torso") {
    if (has("tie")) out.push(<path key="tie" d={`M ${-10 * k} ${SY + 36 * k} L ${10 * k} ${SY + 36 * k} L ${16 * k} ${SY + 170 * k} L 0 ${SY + 190 * k} L ${-16 * k} ${SY + 170 * k} Z`} fill={o.innerColor ?? S.cloth.black} {...st} strokeWidth={ow * 0.8} />);
    if (has("bowtie")) out.push(<path key="bt" d={`M 0 ${SY + 30 * k} l ${-30 * k} ${-14 * k} 0 ${28 * k} Z M 0 ${SY + 30 * k} l ${30 * k} ${-14 * k} 0 ${28 * k} Z`} fill={S.cloth.red} {...st} />);
    if (has("badge")) out.push(<path key="bd" transform={`translate(${-64 * k} ${SY + 80 * k}) scale(${k})`} d="M 0 -22 l 7 14 16 2 -11 11 3 16 -15 -8 -15 8 3 -16 -11 -11 16 -2 Z" fill={o.accent ?? "#E8C55A"} {...st} strokeWidth={ow * 0.6} />);
    if (has("neckerchief")) out.push(<path key="nk" d={`M ${-46 * k} ${SY + 6} Q 0 ${SY + 40 * k} ${46 * k} ${SY + 6} L ${10 * k} ${SY + 70 * k} Z`} fill={o.accent ?? S.cloth.red} {...st} />);
    if (has("pens")) out.push(<g key="pens">{[0, 1, 2].map((i) => <rect key={i} x={(-90 + i * 13) * k} y={SY + 92 * k} width={8 * k} height={30 * k} rx={3} fill={[S.cloth.blue, S.cloth.red, S.ink][i]} />)}</g>);
    if (has("lanyard"))
      out.push(
        <g key="ly">
          <path d={`M ${-36 * k} ${SY + 4} L 0 ${SY + 120 * k} L ${36 * k} ${SY + 4}`} fill="none" stroke={S.cloth.blue} strokeWidth={8 * Math.min(k, 1.6)} />
          <rect x={-26 * k} y={SY + 116 * k} width={52 * k} height={66 * k} rx={6} fill={S.white} {...st} strokeWidth={ow * 0.7} />
          <rect x={-26 * k} y={SY + 116 * k} width={52 * k} height={16 * k} fill={S.cloth.blue} />
        </g>,
      );
    if (has("whistle"))
      out.push(
        <g key="wh">
          <path d={`M ${-34 * k} ${SY + 4} L ${8 * k} ${SY + 110 * k} L ${34 * k} ${SY + 4}`} fill="none" stroke={S.ink} strokeWidth={4 * Math.min(k, 1.6)} />
          <rect x={-6 * k} y={SY + 106 * k} width={40 * k} height={20 * k} rx={9 * k} fill={S.cloth.yellow} {...st} strokeWidth={ow * 0.7} />
        </g>,
      );
    if (has("cross")) out.push(<path key="cr" transform={`translate(${60 * k} ${SY + 110 * k}) scale(${k})`} d="M -9 -26 h 18 v 17 h 17 v 18 h -17 v 17 h -18 v -17 h -17 v -18 h 17 Z" fill={S.white} {...st} strokeWidth={ow * 0.6} />);
    if (has("necklace")) out.push(<g key="nc">{Array.from({length: 9}, (_, i) => { const a = Math.PI * (0.15 + 0.7 * (i / 8)); return <circle key={i} cx={Math.cos(a) * 48 * k} cy={SY + Math.sin(a) * 46 * k} r={6 * k} fill={S.white} stroke={S.ink} strokeWidth={ow * 0.4} />; })}</g>);
    if (has("stethoscope"))
      out.push(
        <g key="stt" fill="none">
          <path d={`M ${-46 * k} ${SY + 2} C ${-60 * k} ${SY + 110 * k} ${30 * k} ${SY + 150 * k} ${40 * k} ${SY + 120 * k}`} stroke={S.ink} strokeWidth={12 * Math.min(k, 1.6)} strokeLinecap="round" />
          <path d={`M ${46 * k} ${SY + 2} C ${56 * k} ${SY + 60 * k} ${44 * k} ${SY + 90 * k} ${40 * k} ${SY + 120 * k}`} stroke={S.ink} strokeWidth={12 * Math.min(k, 1.6)} strokeLinecap="round" />
          <circle cx={40 * k} cy={SY + 130 * k} r={15 * k} fill="#C9CED6" stroke={S.ink} strokeWidth={ow} />
        </g>,
      );
  } else {
    if (has("beard")) out.push(<path key="bd" d="M -112 10 C -110 110 -50 150 0 150 C 50 150 110 110 112 10 C 90 60 60 70 0 72 C -60 70 -90 60 -112 10 Z" fill={o.hairColor} {...st} />);
    if (has("earrings")) out.push(<g key="er"><circle cx={-122} cy={40} r={9} fill={S.cloth.yellow} {...st} strokeWidth={ow * 0.6} /><circle cx={122} cy={40} r={9} fill={S.cloth.yellow} {...st} strokeWidth={ow * 0.6} /></g>);
  }
  return <>{out}</>;
};

const FaceAccessories: React.FC<{o: Outfit; ow: number}> = ({o, ow}) => {
  const st = {stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const};
  const out: React.ReactNode[] = [];
  if (o.acc.includes("mustache")) out.push(<path key="m" d="M -44 44 C -30 26 -8 30 0 38 C 8 30 30 26 44 44 C 30 46 12 48 0 44 C -12 48 -30 46 -44 44 Z" fill={o.hairColor} {...st} />);
  if (o.acc.includes("glasses") || o.acc.includes("sunglasses")) {
    const sun = o.acc.includes("sunglasses");
    out.push(
      <g key="g">
        <circle cx={-44} cy={-8} r={33} fill={sun ? "#1C2230" : "#FFFFFF"} fillOpacity={sun ? 0.92 : 0.12} stroke={S.ink} strokeWidth={ow * 1.1} />
        <circle cx={44} cy={-8} r={33} fill={sun ? "#1C2230" : "#FFFFFF"} fillOpacity={sun ? 0.92 : 0.12} stroke={S.ink} strokeWidth={ow * 1.1} />
        <path d="M -11 -10 Q 0 -18 11 -10" fill="none" stroke={S.ink} strokeWidth={ow} />
        {sun ? <path d="M -62 -20 L -48 -30 M 26 -20 L 40 -30" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.6} /> : null}
      </g>,
    );
  }
  if (o.acc.includes("headset"))
    out.push(
      <g key="hs" fill="none">
        <path d="M -126 0 C -130 -150 130 -150 126 0" stroke={S.ink} strokeWidth={14} />
        <path d="M -124 30 Q -100 90 -40 84" stroke={S.ink} strokeWidth={8} />
      </g>,
    );
  return <>{out}</>;
};

const Held: React.FC<{what: Holding; at: Pt; ow: number}> = ({what, at, ow}) => {
  const st = {stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const};
  const [x, y] = at;
  switch (what) {
    case "phone":
      return (
        <g transform={`translate(${x} ${y}) rotate(-8)`}>
          <rect x={-34} y={-90} width={68} height={130} rx={12} fill="#1D2230" {...st} />
          <rect x={-27} y={-80} width={54} height={106} rx={6} fill="#4FD1C5" />
          <rect x={-18} y={-66} width={36} height={8} rx={4} fill="#FFFFFF" opacity={0.8} />
          <rect x={-18} y={-50} width={26} height={8} rx={4} fill="#FFFFFF" opacity={0.6} />
        </g>
      );
    case "coffee":
      return (
        <g transform={`translate(${x} ${y - 30})`}>
          <path d="M -28 -40 L 28 -40 L 22 30 L -22 30 Z" fill={S.white} {...st} />
          <path d="M 26 -24 C 50 -24 50 10 24 10" fill="none" {...st} />
          <rect x={-29} y={-12} width={56} height={16} fill={S.cloth.brown} />
        </g>
      );
    case "book":
      return (
        <g transform={`translate(${x} ${y - 20}) rotate(-6)`}>
          <rect x={-60} y={-44} width={120} height={84} rx={6} fill={S.cloth.red} {...st} />
          <path d="M 0 -44 L 0 40" {...st} />
        </g>
      );
    case "pointer":
      return <path d={`M ${x} ${y} L ${x + 150} ${y - 110}`} stroke={S.cloth.brown} strokeWidth={10} strokeLinecap="round" />;
    case "wrench":
      return <path d={`M ${x - 10} ${y + 40} L ${x + 10} ${y - 60} m -18 -8 a 22 22 0 1 0 36 6 l -14 4 -6 -14 Z`} fill="#AEB5BF" {...st} />;
    default:
      return null;
  }
};

export type Holding = "phone" | "coffee" | "book" | "pointer" | "wrench" | null;

// ───────────────────────────── COMPONENT ─────────────────────────────
export type CharacterProps = {
  c: ClockW;
  kind?: CharacterKind;
  /** "full" (cos sencer, x,y = peus) · "bust" (pla mitjà que omple la pantalla, x,y = centre del cap) · "face" (primer pla, x,y = centre del cap). */
  framing?: Framing;
  x?: number; y?: number; scale?: number;
  expression?: Expression;
  /** Línia temporal d'expressions (mana sobre `expression`). Canvia cada 1-2 s per mantenir l'atenció. */
  expr?: readonly ExprKey[];
  state?: BodyState;
  /** Lip-sync amb la veu: `true` = sempre que hi ha paraula; `[from, to]` = només dins l'interval. */
  speaking?: boolean | readonly [number, number];
  /** Gir 3/4: -1 (mira a l'esquerra) … 0 (front) … 1 (dreta). */
  turn?: number;
  /** Punt de la pantalla on mira (px). Si no, mirada viva automàtica. */
  lookAt?: {x: number; y: number};
  /** Instants de reacció (bot elàstic + sacseig). */
  reacts?: readonly number[];
  holding?: Holding;
  outfit?: Partial<Outfit>;
  seed?: number;
  opacity?: number;
  /** Entrada/sortida (s). Entrada amb spring; sortida amb fade. */
  from?: number; until?: number;
  enter?: "pop" | "rise" | "left" | "right" | "none";
};

export const Character: React.FC<CharacterProps> = ({
  c, kind = "estudiant", framing = "full", x, y, scale, expression = "neutral", expr, state = "idle", speaking = false,
  turn = 0, lookAt, reacts, holding = null, outfit, seed = 0, opacity = 1, from = -1, until = Infinity, enter = "pop",
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const t = c.t;
  const vis = win2(t, from, until, 0, 0.25);
  if (vis <= 0 || opacity <= 0) return null;
  const o: Outfit = {...OUTFITS[kind], ...outfit};
  const d = dimsFor(framing, o.build);
  const sc = scale ?? (framing === "full" ? (o.build === "kid" ? 0.85 : 1.05) : framing === "bust" ? (o.build === "kid" ? 1.75 : 1.95) : 3.1);
  const px = x ?? W2 / 2;
  const py = y ?? (framing === "full" ? LAYOUT_V2.ground : framing === "bust" ? 900 : 920);
  const ow = Math.max(2, 6.5 / sc) * (framing === "face" ? 1.15 : 1);

  // entrada
  const e = from > 0 ? clamp2(sp2(c, from, {damping: 13, stiffness: 140})) : 1;
  const enterT =
    enter === "rise" ? `translate(0px, ${(1 - e) * 500}px)` :
    enter === "left" ? `translate(${(e - 1) * 900}px, 0px)` :
    enter === "right" ? `translate(${(1 - e) * 900}px, 0px)` :
    enter === "pop" ? `scale(${0.6 + 0.4 * e})` : "";

  const pose = poseFor(state, t, d, seed);
  const rp = reactPulse(t, reacts);
  const breatheK = 1 + Math.sin(t * 1.6 + seed) * 0.012;
  const squashY = 1 + rp * 0.09;
  const squashX = 1 - rp * 0.05;

  // anclatge: full → peus a (px,py); bust/face → centre del cap a (px,py)
  const feetY = d.HIP + d.thigh + d.shin + 20;
  const anchorY = framing === "full" ? feetY : HY;
  const drop = pose.sitDrop ?? 0;

  // cara
  const base: FaceParams = exprAt(t, expr, expression);
  const talkWin: [number, number] | null = speaking === true ? [-Infinity, Infinity] : Array.isArray(speaking) ? [speaking[0], speaking[1]] : null;
  const mouth: MouthShape | undefined = talkWin ? mouthAt(c.words, t, talkWin[0], talkWin[1]) : undefined;
  const blink = blinkAt(t, `${kind}${seed}`);
  let look = gazeAt(t, `${kind}${seed}`, 0.22);
  if (lookAt) {
    const hx = px;
    const hy = py + (framing === "full" ? (HY - feetY) * sc : 0);
    const dx = lookAt.x - hx;
    const dy = lookAt.y - hy;
    const m = Math.max(1, Math.hypot(dx, dy));
    look = {x: (dx / m) * 0.9, y: (dy / m) * 0.9};
  }
  look = {x: look.x + turn * 0.5, y: look.y + (pose.lookDown ?? 0)};
  const faceShift = turn * 24;

  // braços
  const shL: Pt = [-d.shX, d.shY];
  const shR: Pt = [d.shX, d.shY];
  const aL = ik(shL, pose.hl, d.upper, d.fore, -1);
  const aR = ik(shR, pose.hr, d.upper, d.fore, 1);
  const long = o.sleeves === "long";
  const armL = (
    <g key="aL">
      <Limb s={shL} e={aL.e} h={aL.h} w={d.armW} skin={o.skin} sleeve={o.topColor} long={long} ow={ow} />
      <Hand p={aL.h} from={aL.e} r={d.hand} skin={o.skin} ow={ow} kind={pose.handL} />
    </g>
  );
  const armR = (
    <g key="aR">
      <Limb s={shR} e={aR.e} h={aR.h} w={d.armW} skin={o.skin} sleeve={o.topColor} long={long} ow={ow} />
      <Hand p={aR.h} from={aR.e} r={d.hand} skin={o.skin} ow={ow} kind={pose.handR} />
      {holding ? <Held what={holding} at={aR.h} ow={ow} /> : null}
    </g>
  );

  // cames (només full)
  const legs = d.legs ? (
    <g>
      {([-1, 1] as const).map((side) => {
        const hip: Pt = [side * d.hipX, d.HIP - 10];
        const foot = side === -1 ? pose.footL : pose.footR;
        const footP: Pt = [foot[0], foot[1] - drop];
        const leg = ik(hip, footP, d.thigh, d.shin, side);
        const isShort = o.bottom === "shorts";
        const knee = leg.e;
        const pant = isShort ? `M ${hip[0]} ${hip[1]} L ${lerp2(hip[0], knee[0], 0.75)} ${lerp2(hip[1], knee[1], 0.75)}` : `M ${hip[0]} ${hip[1]} L ${knee[0]} ${knee[1]} L ${footP[0]} ${footP[1] - 6}`;
        const fullP = `M ${hip[0]} ${hip[1]} L ${knee[0]} ${knee[1]} L ${footP[0]} ${footP[1]}`;
        return (
          <g key={side} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={fullP} stroke={S.ink} strokeWidth={d.legW * 0.8 + ow * 2} />
            <path d={fullP} stroke={o.skin} strokeWidth={d.legW * 0.8} />
            <path d={pant} stroke={S.ink} strokeWidth={d.legW + ow * 2} />
            <path d={pant} stroke={o.bottom === "skirt" ? o.skin : o.bottomColor} strokeWidth={d.legW} />
            <path d={`M ${footP[0] - side * 8} ${footP[1] + 6} q ${side * 34} -34 ${side * 62} 0 Z`} fill={o.shoes} stroke={S.ink} strokeWidth={ow} />
          </g>
        );
      })}
      {o.bottom !== "skirt" ? (
        <path d={`M ${-d.WW} ${d.BOT - 30} L ${d.WW} ${d.BOT - 30} L ${d.WW - 4} ${d.HIP + 30} L ${-d.WW + 4} ${d.HIP + 30} Z`} fill={o.bottomColor} stroke={S.ink} strokeWidth={ow} />
      ) : (
        <path d={`M ${-d.WW + 6} ${d.BOT - 40} L ${d.WW - 6} ${d.BOT - 40} L ${d.WW + 34} ${d.HIP + d.thigh * 0.8} L ${-d.WW - 34} ${d.HIP + d.thigh * 0.8} Z`} fill={o.bottomColor} stroke={S.ink} strokeWidth={ow} />
      )}
    </g>
  ) : null;

  const headTilt = pose.headTilt + rp * 6 * Math.sin(t * 30);
  const headY = HY + pose.headDy;
  const hatColor = o.hatColor ?? S.cloth.red;
  const cane = d.legs && o.acc.includes("cane") ? (
    <path d={`M ${aL.h[0]} ${aL.h[1]} L ${aL.h[0] - 14} ${feetY - drop} M ${aL.h[0]} ${aL.h[1]} q 0 -36 34 -30`} stroke={S.cloth.brown} strokeWidth={12} strokeLinecap="round" fill="none" />
  ) : null;

  const shakeX = pose.shake ? Math.sin(t * 40) * pose.shake : 0;
  const elderLean = o.build === "elder" ? 3 : 0;

  return (
    <div style={{position: "absolute", left: 0, top: 0, width: W2, height: H2, pointerEvents: "none", opacity: opacity * vis}}>
      <svg width={W2} height={H2} style={{position: "absolute", left: 0, top: 0, overflow: "visible", transform: enterT, transformOrigin: `${px}px ${py}px`}}>
        <g transform={`translate(${px + shakeX} ${py}) scale(${sc}) translate(0 ${-anchorY})`}>
          {framing === "full" ? <ellipse cx={0} cy={feetY - 8} rx={d.SW * 1.2} ry={22} fill="#000000" opacity={0.22} /> : null}
          <g transform={`translate(0 ${pose.bob + drop}) rotate(${pose.lean + elderLean} 0 ${d.HIP}) translate(0 ${feetY}) scale(${squashX * breatheK} ${squashY}) translate(0 ${-feetY})`}>
            {cane}
            {legs}
            {/* coll */}
            <rect x={-30} y={headY + 80} width={60} height={d.SY - headY - 60} rx={14} fill={shade(o.skin, 0.12)} stroke={S.ink} strokeWidth={ow} />
            <Top o={o} d={d} ow={ow} clipId={`${uid}t`} />
            <Accessories o={o} d={d} ow={ow} layer="torso" />
            {pose.overL ? null : armL}
            {pose.overR ? null : armR}
            {/* cap */}
            <g transform={`translate(0 ${headY}) rotate(${headTilt})`}>
              <HairBack style={o.hair} color={o.hairColor} ow={ow} />
              <ellipse cx={-118 + Math.max(0, turn) * 20} cy={10} rx={24} ry={30} fill={o.skin} stroke={S.ink} strokeWidth={ow} opacity={turn > 0.5 ? 0 : 1} />
              <ellipse cx={118 + Math.min(0, turn) * 20} cy={10} rx={24} ry={30} fill={o.skin} stroke={S.ink} strokeWidth={ow} opacity={turn < -0.5 ? 0 : 1} />
              <ellipse cx={0} cy={0} rx={120} ry={114} fill={o.skin} stroke={S.ink} strokeWidth={ow} />
              <ellipse cx={30} cy={40} rx={80} ry={60} fill="#000000" opacity={0.04} />
              <Accessories o={o} d={d} ow={ow} layer="head" />
              <g transform={`translate(${faceShift} 6)`}>
                <Face params={base} mouth={mouth} blink={blink} look={look} skin={o.skin} strokeW={ow * 0.95} />
                <path d={`M ${-4 + turn * 8} 16 q 12 9 0 20`} fill="none" stroke={S.ink} strokeWidth={ow * 0.8} strokeLinecap="round" />
                <FaceAccessories o={o} ow={ow} />
              </g>
              <HairFront style={o.hair} color={o.hairColor} ow={ow} />
              <Hat hat={o.hat} color={hatColor} accent={o.accent ?? "#E8C55A"} ow={ow} />
            </g>
            {pose.overL ? armL : null}
            {pose.overR ? armR : null}
          </g>
        </g>
      </svg>
    </div>
  );
};

/** Grup de personatges en fila (p. ex. multitud o "tots els altres"). */
export const CharacterRow: React.FC<{c: ClockW; kinds: readonly CharacterKind[]; y?: number; scale?: number; expression?: Expression; state?: BodyState; from?: number; gap?: number}> = ({
  c, kinds, y = LAYOUT_V2.ground, scale = 0.55, expression = "neutral", state = "idle", from = -1, gap = 0.08,
}) => (
  <>
    {kinds.map((k, i) => (
      <Character key={i} c={c} kind={k} x={(W2 / (kinds.length + 1)) * (i + 1)} y={y} scale={scale} expression={expression} state={state} seed={i * 3.7} from={from >= 0 ? from + i * gap : -1} />
    ))}
  </>
);
