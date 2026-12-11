/**
 * Cares expressives compartides (persones i cabra). Cada expressió és un vector numèric de
 * paràmetres (`FaceParams`): es poden barrejar i animar suaument (`exprAt`) i combinar amb el
 * lip-sync (`MouthShape`), el parpelleig (`blinkAt`) i la mirada (`gazeAt`).
 * Coordenades locals: centre de la cara (0,0); cap de radi ~120.
 */
import React, {useId} from "react";
import type {Expression} from "./catalog";
import type {MouthShape} from "./talk";
import {OUTLINE, S, clamp2, lerp2, rnd} from "./style";

export type FaceParams = {
  browY: number; browInner: number; browAsym: number;
  eyeOpen: number; eyeArc: number; winkR: number; pupil: number; lidTop: number; lidAngry: number;
  mouthCurve: number; mouthOpen: number; mouthWidth: number; mouthSkew: number; teeth: number;
  blush: number; sweat: number; tears: number; lookX: number; lookY: number;
};

const BASE: FaceParams = {
  browY: 0, browInner: 0, browAsym: 0,
  eyeOpen: 1, eyeArc: 0, winkR: 0, pupil: 1, lidTop: 0, lidAngry: 0,
  mouthCurve: 0.15, mouthOpen: 0, mouthWidth: 1, mouthSkew: 0, teeth: 0,
  blush: 0, sweat: 0, tears: 0, lookX: 0, lookY: 0,
};

const P = (o: Partial<FaceParams>): FaceParams => ({...BASE, ...o});

/** Presets d'expressió. Per afegir-ne una: id a `EXPRESSIONS` (catalog.ts) + entrada aquí. */
export const FACE_PRESETS: Record<Expression, FaceParams> = {
  neutral: P({}),
  happy: P({browY: -5, eyeOpen: 0.95, mouthCurve: 0.85, mouthOpen: 0.22, mouthWidth: 1.15, blush: 0.45, teeth: 0.4}),
  smug: P({browInner: -4, browAsym: 6, lidTop: 0.42, mouthCurve: 0.5, mouthSkew: 0.7, mouthWidth: 0.9}),
  laugh: P({browY: -9, eyeArc: 1, mouthCurve: 1, mouthOpen: 0.85, mouthWidth: 1.3, blush: 0.75, teeth: 0.6}),
  surprised: P({browY: -18, eyeOpen: 1.25, pupil: 0.85, mouthCurve: 0, mouthOpen: 0.55, mouthWidth: 0.6}),
  shocked: P({browY: -24, browInner: 10, eyeOpen: 1.38, pupil: 0.55, mouthCurve: -0.2, mouthOpen: 0.95, mouthWidth: 0.75, sweat: 0.8}),
  scared: P({browY: -10, browInner: 15, eyeOpen: 1.2, pupil: 0.6, mouthCurve: -0.55, mouthOpen: 0.32, mouthWidth: 1.1, teeth: 0.75, sweat: 1}),
  angry: P({browY: 7, browInner: -17, lidAngry: 1, mouthCurve: -0.65, mouthOpen: 0.22, teeth: 0.85, mouthWidth: 1.0}),
  sad: P({browY: -2, browInner: 15, eyeOpen: 0.85, lidTop: 0.25, pupil: 1.1, mouthCurve: -0.75, mouthWidth: 0.8, tears: 0.7}),
  thinking: P({browAsym: 10, lidTop: 0.15, mouthCurve: -0.05, mouthWidth: 0.65, mouthSkew: -0.45, lookX: -0.7, lookY: -0.8}),
  confused: P({browAsym: -12, browInner: 5, mouthCurve: -0.15, mouthSkew: 0.6, mouthWidth: 0.8, sweat: 0.35, lookX: 0.3}),
  skeptical: P({browAsym: 16, lidTop: 0.4, mouthCurve: -0.18, mouthSkew: -0.55, mouthWidth: 0.8, lookX: 0.4}),
  wink: P({winkR: 1, mouthCurve: 0.8, mouthSkew: 0.35, mouthOpen: 0.12, blush: 0.35, teeth: 0.3}),
  determined: P({browY: 4, browInner: -11, lidTop: 0.22, mouthCurve: 0.15, mouthWidth: 0.85}),
  proud: P({browY: -7, eyeArc: 0.85, mouthCurve: 0.65, mouthWidth: 1.05, blush: 0.35}),
  mischief: P({browInner: -9, lidTop: 0.35, mouthCurve: 0.75, mouthSkew: 0.6, mouthOpen: 0.15, teeth: 0.6, mouthWidth: 1.1}),
};

export const blendFace = (a: FaceParams, b: FaceParams, k: number): FaceParams => {
  const out = {} as FaceParams;
  (Object.keys(a) as Array<keyof FaceParams>).forEach((key) => {
    out[key] = lerp2(a[key], b[key], k);
  });
  return out;
};

export type ExprKey = {at: number; e: Expression};

/**
 * Línia temporal d'expressions: `[{at: 0, e: "neutral"}, {at: K.pero, e: "shocked"}, …]`.
 * Transició suau (`blend` s) entre presets. Sense claus → `fallback`.
 */
export const exprAt = (t: number, keys: readonly ExprKey[] | undefined, fallback: Expression = "neutral", blend = 0.16): FaceParams => {
  if (!keys || !keys.length) return FACE_PRESETS[fallback];
  let idx = -1;
  for (let i = 0; i < keys.length; i++) if (keys[i].at <= t) idx = i;
  if (idx < 0) return FACE_PRESETS[fallback];
  const cur = FACE_PRESETS[keys[idx].e];
  const prev = idx > 0 ? FACE_PRESETS[keys[idx - 1].e] : FACE_PRESETS[fallback];
  const k = clamp2((t - keys[idx].at) / blend);
  return blendFace(prev, cur, k * k * (3 - 2 * k));
};

/** Parpelleig natural determinista (0 obert → 1 tancat). Interval 2,4-4,2 s, a vegades doble. */
export const blinkAt = (t: number, seed: string | number = 0): number => {
  const period = 3.1;
  const n = Math.floor(t / period);
  let v = 0;
  for (const m of [n - 1, n]) {
    const bt = m * period + rnd(`blink${seed}:${m}`) * 1.6;
    const shape = (d: number) => (d >= 0 && d < 0.15 ? Math.sin((d / 0.15) * Math.PI) : 0);
    v = Math.max(v, shape(t - bt));
    if (rnd(`dbl${seed}:${m}`) > 0.75) v = Math.max(v, shape(t - bt - 0.22));
  }
  return v;
};

/** Mirada viva: petits moviments sacàdics deterministes ∈ [-1,1]. */
export const gazeAt = (t: number, seed: string | number = 0, amp = 0.35): {x: number; y: number} => {
  const seg = Math.floor(t / 0.85);
  const k = clamp2((t - seg * 0.85) / 0.09);
  const target = (s: number, ax: string) => (rnd(`gz${seed}${ax}:${s}`) * 2 - 1) * amp;
  return {x: lerp2(target(seg - 1, "x"), target(seg, "x"), k), y: lerp2(target(seg - 1, "y"), target(seg, "y"), k) * 0.6};
};

const cleanId = (s: string): string => s.replace(/[^a-zA-Z0-9_-]/g, "");

export type FaceProps = {
  params: FaceParams;
  mouth?: MouthShape;
  blink?: number;
  look?: {x: number; y: number};
  /** Color de pell (parpelles). */
  skin: string;
  variant?: "human" | "goat";
  ink?: string;
  eyeSpacing?: number;
  eyeY?: number;
  mouthY?: number;
  eyeSize?: number;
  /** Colors alternatius (estil neó de la cabra). */
  eyeWhite?: string;
  iris?: string;
  mouthFill?: string;
  strokeW?: number;
};

/** Ulls + celles + boca + extres (rubor, suor, llàgrimes) en coordenades locals de la cara. */
export const Face: React.FC<FaceProps> = ({
  params: p, mouth, blink = 0, look, skin, variant = "human", ink = S.ink,
  eyeSpacing = 44, eyeY = -8, mouthY = 54, eyeSize = 1, eyeWhite = S.eye, iris = "#D9A93A", mouthFill = S.mouth, strokeW = OUTLINE * 0.7,
}) => {
  const uid = cleanId(useId());
  const lx = clamp2(p.lookX + (look?.x ?? 0), -1, 1);
  const ly = clamp2(p.lookY + (look?.y ?? 0), -1, 1);
  const rx = 23 * eyeSize;
  const ry = 27 * eyeSize * clamp2(p.eyeOpen, 0.2, 1.5);
  const goat = variant === "goat";

  const eye = (side: -1 | 1) => {
    const cx = side * eyeSpacing;
    const arc = side === 1 ? Math.max(p.eyeArc, p.winkR) : p.eyeArc;
    const lid = clamp2(Math.max(p.lidTop, blink));
    const clip = `${uid}e${side}`;
    const eyeH = ry * (1 - arc);
    const lidEdge = -eyeH + 2 * eyeH * lid;
    const angryTilt = p.lidAngry * 0.45 * eyeH;
    return (
      <g key={side}>
        {arc < 0.98 && eyeH > 1 ? (
          <g opacity={clamp2((1 - arc) * 2)}>
            <defs>
              <clipPath id={clip}><ellipse cx={cx} cy={eyeY} rx={rx} ry={eyeH} /></clipPath>
            </defs>
            <ellipse cx={cx} cy={eyeY} rx={rx} ry={eyeH} fill={eyeWhite} />
            <g clipPath={`url(#${clip})`}>
              {goat ? (
                <>
                  <circle cx={cx + lx * 7} cy={eyeY + ly * 7} r={15 * eyeSize * p.pupil} fill={iris} />
                  <rect x={cx + lx * 7 - 11 * eyeSize} y={eyeY + ly * 7 - 4.5 * eyeSize * p.pupil} width={22 * eyeSize} height={9 * eyeSize * p.pupil} rx={4.5 * eyeSize} fill={S.pupil} />
                </>
              ) : (
                <circle cx={cx + lx * 8} cy={eyeY + ly * 8} r={12.5 * eyeSize * p.pupil} fill={S.pupil} />
              )}
              <circle cx={cx + lx * 8 + 5 * eyeSize} cy={eyeY + ly * 8 - 6 * eyeSize} r={4.2 * eyeSize} fill="#FFFFFF" opacity={0.95} />
              {lid > 0.01 || p.lidAngry > 0.01 ? (
                <path
                  d={`M ${cx - rx - 4} ${eyeY - eyeH - 6} L ${cx + rx + 4} ${eyeY - eyeH - 6} L ${cx + rx + 4} ${eyeY + lidEdge + (side === -1 ? angryTilt : 0)} L ${cx - rx - 4} ${eyeY + lidEdge + (side === 1 ? angryTilt : 0)} Z`}
                  fill={skin} stroke={ink} strokeWidth={strokeW * 0.8}
                />
              ) : null}
            </g>
            <ellipse cx={cx} cy={eyeY} rx={rx} ry={eyeH} fill="none" stroke={ink} strokeWidth={strokeW} />
          </g>
        ) : null}
        {arc > 0.02 ? (
          <path
            d={`M ${cx - rx} ${eyeY + 4} Q ${cx} ${eyeY - 20 * eyeSize} ${cx + rx} ${eyeY + 4}`}
            fill="none" stroke={ink} strokeWidth={strokeW * 1.15} strokeLinecap="round" opacity={clamp2(arc * 2 - 0.4)}
          />
        ) : null}
      </g>
    );
  };

  const brow = (side: -1 | 1) => {
    const cx = side * eyeSpacing;
    const y = eyeY - ry - 16 + p.browY - side * p.browAsym * 0.5;
    const inner = cx - side * 18;
    const outer = cx + side * 20;
    const innerY = y - p.browInner;
    return (
      <path key={`b${side}`} d={`M ${inner} ${innerY} Q ${cx} ${y - 7} ${outer} ${y + 2}`} fill="none" stroke={ink} strokeWidth={strokeW * 1.55} strokeLinecap="round" />
    );
  };

  // ── boca ──
  const tOpen = mouth?.open ?? 0;
  const open = clamp2(Math.max(p.mouthOpen, tOpen * 0.85));
  const roundK = (mouth?.round ?? 0) * tOpen;
  const wideK = (mouth?.wide ?? 0) * tOpen;
  const w = 44 * p.mouthWidth * lerp2(1, 0.6, roundK) * lerp2(1, 1.12, wideK) * (goat ? 0.9 : 1);
  const c = p.mouthCurve * (1 - open * 0.35);
  const yL = mouthY - c * 12 + p.mouthSkew * 9;
  const yR = mouthY - c * 12 - p.mouthSkew * 9;
  const topC = mouthY + c * 10 - open * 10;
  const botC = mouthY + c * 22 + open * 62;
  const mClip = `${uid}m`;
  const mouthPath = `M ${-w} ${yL} Q 0 ${topC} ${w} ${yR} Q 0 ${botC} ${-w} ${yL} Z`;

  return (
    <g>
      {p.blush > 0.01 ? (
        <>
          <ellipse cx={-eyeSpacing - 22} cy={eyeY + 40} rx={22} ry={12} fill={S.blush} opacity={0.55 * p.blush} />
          <ellipse cx={eyeSpacing + 22} cy={eyeY + 40} rx={22} ry={12} fill={S.blush} opacity={0.55 * p.blush} />
        </>
      ) : null}
      {eye(-1)}
      {eye(1)}
      {brow(-1)}
      {brow(1)}
      {open > 0.05 ? (
        <g>
          <defs><clipPath id={mClip}><path d={mouthPath} /></clipPath></defs>
          <path d={mouthPath} fill={mouthFill} />
          <g clipPath={`url(#${mClip})`}>
            {p.teeth > 0.02 ? <rect x={-w} y={Math.min(yL, yR, topC) - 4} width={w * 2} height={8 + 12 * p.teeth} fill="#FFFFFF" /> : null}
            <ellipse cx={0} cy={botC * 0.5 + mouthY * 0.5 + 10} rx={w * 0.6} ry={14 * open + 4} fill={S.tongue} />
          </g>
          <path d={mouthPath} fill="none" stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
        </g>
      ) : (
        <path d={`M ${-w} ${yL} Q 0 ${mouthY + c * 26} ${w} ${yR}`} fill="none" stroke={ink} strokeWidth={strokeW * 1.1} strokeLinecap="round" />
      )}
      {p.sweat > 0.02 ? (
        <path
          d={`M ${eyeSpacing + 62} ${eyeY - 52} q -11 18 0 26 q 11 -8 0 -26 Z`}
          fill={S.sweat} stroke={ink} strokeWidth={strokeW * 0.6} opacity={clamp2(p.sweat * 1.4)}
          transform={`translate(0 ${(1 - p.sweat) * -10})`}
        />
      ) : null}
      {p.tears > 0.02 ? (
        <>
          <path d={`M ${-eyeSpacing} ${eyeY + ry} q -6 ${30 * p.tears} 0 ${46 * p.tears}`} stroke={S.sweat} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.85} />
          <path d={`M ${eyeSpacing} ${eyeY + ry} q 6 ${30 * p.tears} 0 ${46 * p.tears}`} stroke={S.sweat} strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.85} />
        </>
      ) : null}
    </g>
  );
};
