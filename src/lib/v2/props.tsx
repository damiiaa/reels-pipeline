/**
 * Objectes grans (mateix estil que els personatges: contorn gruixut + colors plans) i targetes UI
 * grans estil referència ("TU PREGUNTA", "INGENIERO", "700 còpies").
 * `<Prop kind x y scale …>`: x,y = base-centre de l'objecte (on es recolza). Afegir-ne un: id a
 * `PROP_KINDS` (catalog.ts) + entrada a `PROPS`.
 */
import React, {useId} from "react";
import type {PropKind} from "./catalog";
import {H2, MONO2, S, STORY_FONT, W2, clamp2, lerp2, shade, sp2, win2, type Clk} from "./style";

type PD = {t: number; value: number; label?: string; color: string; ow: number; variant?: string; children?: React.ReactNode};
const st = (ow: number) => ({stroke: S.ink, strokeWidth: ow, strokeLinejoin: "round" as const, strokeLinecap: "round" as const});

const Phone: React.FC<PD> = ({ow, color, children, value}) => (
  <g>
    <rect x={-150} y={-600} width={300} height={600} rx={44} fill="#1D2230" {...st(ow)} />
    <rect x={-132} y={-580} width={264} height={560} rx={30} fill={color} />
    {children ? <foreignObject x={-132} y={-580} width={264} height={560}><div style={{width: 264, height: 560, overflow: "hidden", borderRadius: 30}}>{children}</div></foreignObject> : (
      <g>
        {[0, 1, 2, 3].map((i) => <rect key={i} x={-100} y={-500 + i * 70} width={lerp2(120, 200, (i * 37) % 10 / 10)} height={30} rx={15} fill="#FFFFFF" opacity={0.85} />)}
        <rect x={-100} y={-170} width={200 * clamp2(value || 0.6)} height={24} rx={12} fill="#FFFFFF" />
      </g>
    )}
    <rect x={-40} y={-570} width={80} height={18} rx={9} fill="#1D2230" />
  </g>
);

const Laptop: React.FC<PD> = ({ow, color, children, t}) => (
  <g>
    <rect x={-330} y={-460} width={660} height={420} rx={22} fill="#AEB5BF" {...st(ow)} />
    <rect x={-305} y={-436} width={610} height={372} rx={10} fill={color} />
    {children ? <foreignObject x={-305} y={-436} width={610} height={372}><div style={{width: 610, height: 372, overflow: "hidden"}}>{children}</div></foreignObject> : (
      <g>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-270} y={-400 + i * 60} width={(180 + ((i * 97) % 300)) * clamp2((t * 0.8 - i * 0.3) % 3)} height={22} rx={11} fill="#FFFFFF" opacity={0.8} />)}</g>
    )}
    <path d="M -400 -40 L 400 -40 L 370 0 L -370 0 Z" fill="#C9CED6" {...st(ow)} />
    <circle cx={0} cy={-448} r={5} fill="#2A2F3A" />
  </g>
);

const Desk: React.FC<PD> = ({ow, color, label}) => (
  <g>
    <rect x={-480} y={-300} width={960} height={44} rx={10} fill={shade(color, -0.15)} {...st(ow)} />
    <path d="M -440 -256 L 440 -256 L 400 0 L -400 0 Z" fill={color} {...st(ow)} />
    {label ? <text x={0} y={-110} textAnchor="middle" fontFamily={STORY_FONT} fontWeight={700} fontSize={64} letterSpacing={10} fill="#E8ECF5">{label}</text> : null}
  </g>
);

const Glass: React.FC<PD> = ({ow, value, t, color}) => {
  const gid = `g${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const lvl = clamp2(value || 0.7);
  const top = -420;
  const wy = lerp2(-20, top + 30, lvl);
  const pts = Array.from({length: 11}, (_, i) => `${-150 + i * 30 + (wy - top) * 0.06 * (i / 10 - 0.5) * 2},${wy + Math.sin(i * 0.9 + t * 3) * 6}`).join(" ");
  return (
    <g>
      <path d={`M -170 ${top} L 170 ${top} L 140 0 L -140 0 Z`} fill="#FFFFFF" fillOpacity={0.25} />
      <clipPath id={gid}><path d={`M -170 ${top} L 170 ${top} L 140 0 L -140 0 Z`} /></clipPath>
      <g clipPath={`url(#${gid})`}>
        <polygon points={`-200,10 ${pts} 200,10`} fill={color} opacity={0.9} />
        {[0, 1, 2].map((i) => <circle key={i} cx={-40 + i * 50} cy={-30 - ((t * 60 + i * 50) % Math.max(20, -wy))} r={8} fill="#FFFFFF" opacity={0.6} />)}
      </g>
      <path d={`M -170 ${top} L 170 ${top} L 140 0 L -140 0 Z`} fill="none" stroke="#E6F2FF" strokeWidth={ow * 1.2} />
      <path d={`M -120 ${top + 40} L -100 -40`} stroke="#FFFFFF" strokeWidth={14} opacity={0.4} strokeLinecap="round" />
      <ellipse cx={0} cy={top} rx={170} ry={18} fill="none" stroke="#E6F2FF" strokeWidth={ow} />
    </g>
  );
};

const Pot: React.FC<PD> = ({ow, t, value}) => (
  <g>
    <path d="M -380 -440 L 380 -440 L 360 -40 Q 0 20 -360 -40 Z" fill="#B8C0CA" {...st(ow)} />
    <path d="M -300 -420 L -280 -60" stroke="#FFFFFF" strokeWidth={30} opacity={0.35} strokeLinecap="round" />
    <ellipse cx={0} cy={-440} rx={380} ry={70} fill="#DDE3EA" {...st(ow)} />
    <ellipse cx={0} cy={-430} rx={340} ry={52} fill="#E8F2FA" />
    {[-420, 420].map((x, i) => <rect key={i} x={x - 30} y={-400} width={60} height={30} rx={14} fill="#8C949E" {...st(ow)} />)}
    {Array.from({length: 7}, (_, i) => {
      const ph = (t * 0.6 + i / 7) % 1;
      return <circle key={i} cx={-250 + i * 80 + Math.sin(t + i) * 20} cy={-470 - ph * 380} r={40 + ph * 50} fill="#FFFFFF" opacity={(1 - ph) * 0.35 * clamp2(value || 1)} />;
    })}
    {Array.from({length: 14}, (_, i) => <path key={i} d={`M ${-320 + i * 49} 30 q 18 ${-50 - Math.sin(t * 9 + i) * 20} 36 0 Z`} fill={i % 2 ? "#7CC8FF" : "#3E8BFF"} opacity={0.9} />)}
  </g>
);

const Calculator: React.FC<PD> = ({ow, label}) => (
  <g>
    <rect x={-170} y={-520} width={340} height={520} rx={30} fill="#2A2F3A" {...st(ow)} />
    <rect x={-140} y={-490} width={280} height={110} rx={12} fill="#BFD9B0" />
    <text x={125} y={-410} textAnchor="end" fontFamily={MONO2} fontSize={64} fontWeight={800} fill="#1E2A18">{label ?? "0"}</text>
    {Array.from({length: 16}, (_, i) => <rect key={i} x={-140 + (i % 4) * 72} y={-350 + Math.floor(i / 4) * 82} width={60} height={66} rx={12} fill={i % 4 === 3 ? S.cloth.orange : "#4A5160"} {...st(ow * 0.6)} />)}
  </g>
);

const Whiteboard: React.FC<PD> = ({ow, children}) => (
  <g>
    <rect x={-460} y={-640} width={920} height={600} rx={16} fill="#FFFFFF" stroke="#9AA3AE" strokeWidth={ow * 3} />
    {children ? <foreignObject x={-440} y={-620} width={880} height={560}><div style={{width: 880, height: 560}}>{children}</div></foreignObject> : null}
    <path d="M -300 -40 L -340 0 M 300 -40 L 340 0" {...st(ow)} />
  </g>
);

const ClockP: React.FC<PD> = ({ow, t, value}) => {
  const a = (value ? value * 360 : t * 60) * (Math.PI / 180);
  return (
    <g transform="translate(0 -220)">
      <circle r={210} fill="#FFFFFF" {...st(ow * 1.6)} />
      {Array.from({length: 12}, (_, i) => <path key={i} d={`M ${Math.sin((i * Math.PI) / 6) * 170} ${-Math.cos((i * Math.PI) / 6) * 170} L ${Math.sin((i * Math.PI) / 6) * 190} ${-Math.cos((i * Math.PI) / 6) * 190}`} stroke={S.ink} strokeWidth={10} strokeLinecap="round" />)}
      <path d={`M 0 0 L ${Math.sin(a / 12) * 100} ${-Math.cos(a / 12) * 100}`} stroke={S.ink} strokeWidth={16} strokeLinecap="round" />
      <path d={`M 0 0 L ${Math.sin(a) * 160} ${-Math.cos(a) * 160}`} stroke={S.cloth.red} strokeWidth={8} strokeLinecap="round" />
      <circle r={14} fill={S.ink} />
    </g>
  );
};

const Car: React.FC<PD> = ({ow, color, t, value}) => {
  const spin = t * (value || 1) * 600;
  return (
    <g>
      <path d="M -420 -90 L -420 -200 Q -400 -240 -300 -250 L -200 -380 Q -170 -410 -120 -410 L 160 -410 Q 210 -410 240 -370 L 320 -250 Q 420 -240 430 -180 L 430 -90 Z" fill={color} {...st(ow)} />
      <path d="M -180 -370 L -110 -380 L -110 -260 L -270 -260 Z M -80 -380 L 140 -380 L 210 -260 L -80 -260 Z" fill="#BFE3FF" {...st(ow * 0.8)} />
      {[-250, 260].map((x, i) => (
        <g key={i} transform={`translate(${x} -90) rotate(${spin})`}>
          <circle r={86} fill="#22252B" {...st(ow)} />
          <circle r={40} fill="#C9CED6" />
          <path d="M -40 0 L 40 0 M 0 -40 L 0 40" stroke="#8C949E" strokeWidth={8} />
        </g>
      ))}
      <rect x={380} y={-210} width={40} height={30} rx={8} fill="#FFE59A" />
    </g>
  );
};

const Ball: React.FC<PD> = ({ow, t, color, value}) => (
  <g transform={`translate(0 -110) rotate(${t * 200 * (value || 0)})`}>
    <circle r={110} fill={color} {...st(ow)} />
    <path d="M -110 0 Q 0 -60 110 0 M -110 0 Q 0 60 110 0 M 0 -110 Q -50 0 0 110" fill="none" stroke={shade(color, 0.3)} strokeWidth={ow} />
  </g>
);

const Ladder: React.FC<PD> = ({ow}) => (
  <g>
    <path d="M -110 0 L -60 -900 M 110 0 L 60 -900" stroke="#C99A5B" strokeWidth={30} strokeLinecap="round" />
    {Array.from({length: 8}, (_, i) => <path key={i} d={`M ${-104 + i * 5.5} ${-90 - i * 105} L ${104 - i * 5.5} ${-90 - i * 105}`} stroke="#A87C45" strokeWidth={22} strokeLinecap="round" />)}
    <path d="M -110 0 L -60 -900 M 110 0 L 60 -900" fill="none" stroke={S.ink} strokeWidth={ow * 0.5} opacity={0.4} />
  </g>
);

const Sign: React.FC<PD> = ({ow, label, color}) => (
  <g>
    <rect x={-14} y={-600} width={28} height={600} fill="#8C949E" {...st(ow)} />
    <rect x={-320} y={-760} width={640} height={240} rx={26} fill={color} {...st(ow * 1.2)} />
    <text x={0} y={-610} textAnchor="middle" fontFamily={STORY_FONT} fontWeight={800} fontSize={92} fill="#FFFFFF" stroke={S.ink} strokeWidth={ow * 0.6}>{label ?? "STOP"}</text>
  </g>
);

const Money: React.FC<PD> = ({ow, value, t}) => {
  const n = Math.max(1, Math.round(12 * clamp2(value || 0.5)));
  return (
    <g>
      {Array.from({length: n}, (_, i) => (
        <g key={i} transform={`translate(${Math.sin(i * 2.3) * 14} ${-i * 34}) rotate(${Math.sin(i * 1.7 + t * 0.2) * 3})`}>
          <rect x={-230} y={-34} width={460} height={34} rx={6} fill="#5DBB63" {...st(ow * 0.8)} />
          <rect x={-40} y={-34} width={80} height={34} fill="#F5E6A8" />
        </g>
      ))}
    </g>
  );
};

const Fire: React.FC<PD> = ({t, value}) => {
  const k = 0.5 + 0.5 * clamp2(value || 1);
  const flame = (sx: number, h: number, col: string, ph: number) =>
    `M ${sx - 90 * k} 0 C ${sx - 110 * k} ${-h * 0.5} ${sx + Math.sin(t * 9 + ph) * 30} ${-h * 0.7} ${sx + Math.sin(t * 7 + ph) * 20} ${-h} C ${sx + 40} ${-h * 0.6} ${sx + 120 * k} ${-h * 0.4} ${sx + 90 * k} 0 Z`;
  return (
    <g>
      <path d={flame(0, 520 * k + Math.sin(t * 11) * 20, "", 0)} fill="#FF5A2A" />
      <path d={flame(-60, 340 * k, "", 1.3)} fill="#FF8A2A" />
      <path d={flame(60, 380 * k, "", 2.1)} fill="#FF8A2A" />
      <path d={flame(0, 260 * k + Math.sin(t * 13) * 15, "", 0.7)} fill="#FFD84A" />
    </g>
  );
};

const Bulb: React.FC<PD> = ({ow, value, t}) => {
  const on = clamp2(value);
  return (
    <g transform="translate(0 -60)">
      {on > 0 ? <circle cx={0} cy={-260} r={260 + Math.sin(t * 6) * 10} fill="#FFE27A" opacity={0.25 * on} /> : null}
      {on > 0 ? Array.from({length: 8}, (_, i) => <path key={i} transform={`rotate(${i * 45} 0 -260)`} d="M 0 -480 L 0 -540" stroke="#FFE27A" strokeWidth={18} strokeLinecap="round" opacity={on} />) : null}
      <circle cx={0} cy={-260} r={170} fill={on > 0.5 ? "#FFE27A" : "#E8ECF0"} {...st(ow * 1.2)} />
      <path d="M -70 -110 L 70 -110 L 60 0 L -60 0 Z" fill="#AEB5BF" {...st(ow)} />
      <path d="M -60 -260 Q -30 -320 0 -260 Q 30 -200 60 -260" fill="none" stroke={on > 0.5 ? "#F28C28" : "#9AA3AE"} strokeWidth={ow * 1.2} />
    </g>
  );
};

const Book: React.FC<PD> = ({ow, color, label}) => (
  <g>
    <path d="M -300 0 L -300 -380 Q -150 -420 0 -370 Q 150 -420 300 -380 L 300 0 Q 150 -40 0 10 Q -150 -40 -300 0 Z" fill="#FFFFFF" {...st(ow)} />
    <path d="M 0 -370 L 0 10" {...st(ow)} />
    <path d="M -320 20 L -320 -360 L -300 -380 L -300 0 Z M 320 20 L 320 -360 L 300 -380 L 300 0 Z" fill={color} {...st(ow)} />
    {label ? <text x={-150} y={-200} textAnchor="middle" fontFamily={STORY_FONT} fontWeight={800} fontSize={60} fill={S.ink}>{label}</text> : null}
  </g>
);

const Coffee: React.FC<PD> = ({ow, t}) => (
  <g>
    {[0, 1, 2].map((i) => <path key={i} d={`M ${-60 + i * 60} -340 q ${Math.sin(t * 2 + i) * 30} -60 0 -120 q ${-Math.sin(t * 2 + i) * 30} -60 0 -120`} fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" opacity={0.35} />)}
    <path d="M -150 -320 L 150 -320 L 120 0 L -120 0 Z" fill="#FFFFFF" {...st(ow)} />
    <path d="M 140 -260 C 260 -260 260 -80 130 -80" fill="none" {...st(ow * 1.6)} />
    <rect x={-146} y={-220} width={292} height={70} fill={S.cloth.red} />
  </g>
);

// ───────────── MICROONES + CUBERTERIA (reutilitzables per a vídeos de microones) ─────────────
/** Geometria pública de la forqueta (unitats locals, base del mànec a y=0, puntes a y=FORK_TIP_Y). */
export const FORK_TIP_Y = -720;
export const FORK_TINES_X = [-85, -28.3, 28.3, 85] as const;
/** Contorn complet de la forqueta (per a `evolvePath` / `getPointAtLength` a les escenes neó). */
export const FORK_OUTLINE =
  "M -26 0 L -26 -380 Q -100 -395 -100 -470 L -100 -705 Q -85 -735 -70 -705 L -70 -480 L -43 -480 L -43 -705 Q -28 -735 -13 -705 L -13 -480 " +
  "L 13 -480 L 13 -705 Q 28 -735 43 -705 L 43 -480 L 70 -480 L 70 -705 Q 85 -735 100 -705 L 100 -470 Q 100 -395 26 -380 L 26 0 Q 0 22 -26 0 Z";
/** Contorn complet de la cullera (bol a dalt, mànec a baix). */
export const SPOON_OUTLINE =
  "M -24 0 L -24 -380 C -24 -400 -110 -430 -110 -560 C -110 -680 -60 -735 0 -735 C 60 -735 110 -680 110 -560 C 110 -430 24 -400 24 -380 L 24 0 Q 0 22 -24 0 Z";

/** Llamps deterministes (canvien ~16 cops/s) entre dos punts. */
export const boltPath = (x0: number, y0: number, x1: number, y1: number, t: number, seed: number, segs = 7, amp = 40): string => {
  const f = Math.floor(t * 16);
  let d = `M ${x0} ${y0}`;
  for (let i = 1; i < segs; i++) {
    const k = i / segs;
    const j = (Math.sin((f + 1) * 12.9898 + seed * 78.233 + i * 37.719) * 43758.5453) % 1;
    const nx = -(y1 - y0); const ny = x1 - x0; const nl = Math.hypot(nx, ny) || 1;
    d += ` L ${x0 + (x1 - x0) * k + (nx / nl) * j * amp} ${y0 + (y1 - y0) * k + (ny / nl) * j * amp}`;
  }
  return `${d} L ${x1} ${y1}`;
};

/** Forqueta: `value` = brillantor vermella de les puntes (0..1); `variant="sparks"` = guspires a les puntes. */
const Forqueta: React.FC<PD> = ({ow, t, value, variant}) => {
  const g = clamp2(value);
  return (
    <g>
      <path d={FORK_OUTLINE} fill="#C9D1DA" {...st(ow)} />
      <path d="M -10 -40 L -10 -360" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" opacity={0.6} />
      {FORK_TINES_X.map((x, i) => (
        <g key={i}>
          {g > 0 ? <circle cx={x} cy={FORK_TIP_Y + 10} r={34 + 10 * Math.sin(t * 20 + i)} fill="#FF3B5C" opacity={0.55 * g} /> : null}
          {g > 0 ? <circle cx={x} cy={FORK_TIP_Y + 10} r={12} fill="#FFE1E6" opacity={g} /> : null}
          {variant === "sparks" ? <path d={boltPath(x, FORK_TIP_Y, x + (i - 1.5) * 70, FORK_TIP_Y - 170, t, i, 5, 26)} fill="none" stroke="#E9DDFF" strokeWidth={8} strokeLinecap="round" /> : null}
        </g>
      ))}
    </g>
  );
};

/** Cullera llisa: `value` = brillantor suau (0..1). */
const Cullera: React.FC<PD> = ({ow, value}) => (
  <g>
    {value > 0 ? <ellipse cx={0} cy={-560} rx={150} ry={210} fill="#7CF5E0" opacity={0.25 * clamp2(value)} /> : null}
    <path d={SPOON_OUTLINE} fill="#C9D1DA" {...st(ow)} />
    <ellipse cx={-30} cy={-600} rx={30} ry={80} fill="#FFFFFF" opacity={0.55} />
    <path d="M -8 -40 L -8 -360" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" opacity={0.6} />
  </g>
);

/**
 * Microones de cuina (cos 800×500, base-centre a 0,0). `value` = llum interior (0..1), `label` = display,
 * `color` = color de la llum, `variant`: "plasma" (tempesta de llamps dins), "off". `children` = SVG dins la finestra,
 * en coordenades amb origen al centre del plat (0,0) i ~440×300 útils.
 */
export const MW = {winX: -360, winY: -460, winW: 510, winH: 410, plateX: -105, plateY: -110} as const;
const Microones: React.FC<PD> = ({ow, t, value, label, color, variant, children}) => {
  const cid = `mw${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const light = clamp2(value);
  const plasma = variant === "plasma";
  const flick = plasma ? 0.65 + 0.35 * Math.abs(Math.sin(t * 37)) : 1;
  return (
    <g>
      <rect x={-400} y={-500} width={800} height={500} rx={40} fill="#D5D9DE" {...st(ow)} />
      <rect x={-380} y={-20} width={760} height={14} rx={7} fill="#AEB4BC" />
      <clipPath id={cid}><rect x={MW.winX} y={MW.winY} width={MW.winW} height={MW.winH} rx={24} /></clipPath>
      <g clipPath={`url(#${cid})`}>
        <rect x={MW.winX} y={MW.winY} width={MW.winW} height={MW.winH} fill="#1A2028" />
        {light > 0 ? <rect x={MW.winX} y={MW.winY} width={MW.winW} height={MW.winH} fill={color} opacity={0.55 * light * flick} /> : null}
        <ellipse cx={MW.plateX} cy={MW.plateY + 30} rx={210} ry={40} fill="#E9EEF2" opacity={0.85} stroke={S.ink} strokeWidth={ow * 0.6} />
        <g transform={`translate(${MW.plateX} ${MW.plateY})`}>{children}</g>
        {plasma ? (
          <g>
            <rect x={MW.winX} y={MW.winY} width={MW.winW} height={MW.winH} fill="#B48CFF" opacity={0.25 * flick} />
            {Array.from({length: 6}, (_, i) => (
              <path key={i} d={boltPath(MW.plateX + (i - 2.5) * 40, MW.plateY - 40, MW.plateX + (i - 2.5) * 95, MW.winY + 10, t, i + 3, 7, 46)}
                fill="none" stroke={i % 2 ? "#FFFFFF" : "#E2D2FF"} strokeWidth={i % 2 ? 6 : 10} strokeLinecap="round" strokeLinejoin="round" opacity={flick} />
            ))}
          </g>
        ) : null}
        <path d={`M ${MW.winX + 30} ${MW.winY + 40} L ${MW.winX + 140} ${MW.winY + 40} L ${MW.winX + 40} ${MW.winY + 200}`} fill="#FFFFFF" opacity={0.08} />
      </g>
      <rect x={MW.winX} y={MW.winY} width={MW.winW} height={MW.winH} rx={24} fill="none" {...st(ow)} />
      <rect x={168} y={-440} width={16} height={380} rx={8} fill="#AEB4BC" {...st(ow * 0.7)} />
      <rect x={205} y={-450} width={170} height={80} rx={12} fill="#10161E" {...st(ow * 0.7)} />
      <text x={290} y={-395} textAnchor="middle" fontFamily={MONO2} fontSize={44} fontWeight={800} fill={plasma ? "#FF3B5C" : "#5CFF9D"}>{label ?? "0:30"}</text>
      {Array.from({length: 6}, (_, i) => (
        <rect key={i} x={215 + (i % 2) * 82} y={-345 + Math.floor(i / 2) * 58} width={66} height={42} rx={10} fill="#EEF1F4" {...st(ow * 0.5)} />
      ))}
      <circle cx={290} cy={-110} r={50} fill="#EEF1F4" {...st(ow * 0.7)} />
      <path d={`M 290 -110 L ${290 + Math.sin(t * (light > 0 ? 1.5 : 0)) * 36} ${-110 - Math.cos(t * (light > 0 ? 1.5 : 0)) * 36}`} stroke={S.ink} strokeWidth={ow} strokeLinecap="round" />
      {[-330, 330].map((x, i) => <rect key={i} x={x - 30} y={-4} width={60} height={20} rx={8} fill="#6B7280" {...st(ow * 0.6)} />)}
    </g>
  );
};

// ───────────── MICROONES 12CM · NOUS OBJECTES ─────────────
/** Llauna de refresc vermella (~12 cm). `variant="measure"` mostra la cota lateral de 12 cm. */
const Llauna: React.FC<PD> = ({ow, color, label, variant}) => (
  <g>
    <path d="M -112 -390 Q -112 -420 -82 -424 L 82 -424 Q 112 -420 112 -390 L 112 -28 Q 112 0 82 0 L -82 0 Q -112 0 -112 -28 Z" fill={color} {...st(ow)} />
    {/* Franja blanca estil refresc */}
    <path d="M -112 -245 Q -40 -290 0 -225 Q 45 -165 112 -205 L 112 -145 Q 45 -105 0 -165 Q -40 -230 -112 -185 Z" fill="#FFFFFF" opacity={0.92} />
    {/* Vores metàl·liques superior i inferior */}
    <ellipse cx={0} cy={-424} rx={94} ry={18} fill="#DCE2E8" {...st(ow * 0.85)} />
    <ellipse cx={0} cy={-424} rx={68} ry={10} fill="#B8C1CB" stroke={S.ink} strokeWidth={ow * 0.5} />
    {/* Anella superior */}
    <ellipse cx={16} cy={-428} rx={22} ry={9} fill="none" stroke={S.ink} strokeWidth={ow * 0.7} />
    <path d="M -86 -10 Q 0 10 86 -10" fill="none" stroke="#B8C1CB" strokeWidth={12} strokeLinecap="round" />
    {/* Reflex brillant */}
    <rect x={-80} y={-380} width={22} height={330} rx={11} fill="#FFFFFF" opacity={0.32} />
    <text x={0} y={-278} textAnchor="middle" fontFamily={STORY_FONT} fontWeight={900} fontSize={48} fill="#FFFFFF" stroke={S.ink} strokeWidth={ow * 0.45}>{label ?? "COLA"}</text>
    {variant === "measure" ? (
      <g>
        <path d="M 145 -424 L 185 -424 M 165 -424 L 165 0 M 145 0 L 185 0" stroke="#00F5D4" strokeWidth={ow * 1.1} strokeLinecap="round" />
        <text x={202} y={-200} fontFamily={MONO2} fontWeight={900} fontSize={44} fill="#00F5D4">12 cm</text>
      </g>
    ) : null}
  </g>
);

/** Bacteri microscòpic estil cartoon verd/cian fluorescent (1 μm). */
const Bacteri: React.FC<PD> = ({ow, t, color, label}) => {
  const wiggle = Math.sin(t * 6);
  const w2 = Math.cos(t * 7.5);
  return (
    <g transform="translate(0 -180)">
      {/* Flagels animats */}
      <path d={`M -165 -18 Q -240 ${-45 + wiggle * 32} -305 ${-10 - wiggle * 28} T -415 ${-20 + wiggle * 30}`} fill="none" stroke="#5CFF9D" strokeWidth={ow * 1.1} strokeLinecap="round" />
      <path d={`M -165 20 Q -235 ${55 - w2 * 28} -300 ${20 + w2 * 26} T -400 ${42 - w2 * 28}`} fill="none" stroke="#00F5D4" strokeWidth={ow * 0.9} strokeLinecap="round" />
      {/* Halo fluorescent */}
      <rect x={-195} y={-105} width={390} height={210} rx={105} fill={color} opacity={0.2} />
      {/* Cilis petits al contorn */}
      {Array.from({length: 14}, (_, i) => {
        const ang = (i / 14) * Math.PI * 2;
        const cx = Math.cos(ang) * 168;
        const cy = Math.sin(ang) * 84;
        const dx = Math.cos(ang) * (24 + Math.sin(t * 9 + i) * 5);
        const dy = Math.sin(ang) * (24 + Math.sin(t * 9 + i) * 5);
        return <line key={i} x1={cx} y1={cy} x2={cx + dx} y2={cy + dy} stroke="#7CF5B8" strokeWidth={ow * 0.75} strokeLinecap="round" />;
      })}
      {/* Càpsula del bacteri */}
      <rect x={-172} y={-84} width={344} height={168} rx={84} fill={color} {...st(ow * 1.1)} />
      <rect x={-148} y={-62} width={296} height={124} rx={62} fill={shade(color, -0.18)} opacity={0.8} />
      {/* ADN / ribosomes interns */}
      <path d={`M -90 -8 Q -50 ${-42 + wiggle * 8} 0 0 T 90 ${8 - wiggle * 8}`} fill="none" stroke="#0B3D2E" strokeWidth={12} strokeLinecap="round" opacity={0.65} />
      <circle cx={-60} cy={26} r={14} fill="#D6FFE8" opacity={0.75} />
      <circle cx={68} cy={-24} r={18} fill="#D6FFE8" opacity={0.75} />
      <circle cx={18} cy={30} r={10} fill="#D6FFE8" opacity={0.7} />
      {/* Ulls cartoon simpàtics */}
      <circle cx={88} cy={-16} r={15} fill="#FFFFFF" stroke={S.ink} strokeWidth={ow * 0.6} />
      <circle cx={126} cy={-16} r={15} fill="#FFFFFF" stroke={S.ink} strokeWidth={ow * 0.6} />
      <circle cx={92} cy={-16} r={6} fill={S.ink} />
      <circle cx={130} cy={-16} r={6} fill={S.ink} />
      <path d="M 96 14 Q 108 26 122 14" fill="none" stroke={S.ink} strokeWidth={ow * 0.65} strokeLinecap="round" />
      {label ? <text x={0} y={148} textAnchor="middle" fontFamily={MONO2} fontWeight={900} fontSize={44} fill="#5CFF9D">{label}</text> : null}
    </g>
  );
};

/** Torre i antena de ràdar militar gegant dels anys 40. `value` = intensitat dels polsos d'ona (0..1). */
const AntenaRadar: React.FC<PD> = ({ow, t, value, color}) => {
  const pulse = clamp2(value || 0.9);
  const dishTilt = Math.sin(t * 2.2) * 8;
  return (
    <g>
      {/* Estructura metàl·lica reticulada */}
      <path d="M -160 0 L -55 -660 L 55 -660 L 160 0" fill="none" stroke={color} strokeWidth={ow * 2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M -160 0 L -55 -660 L 55 -660 L 160 0" fill="none" stroke={S.ink} strokeWidth={ow * 0.8} strokeLinecap="round" strokeLinejoin="round" />
      {[0, 1, 2, 3, 4].map((i) => {
        const y0 = -i * 130;
        const y1 = -(i + 1) * 130;
        const w0 = lerp2(155, 56, i / 5);
        const w1 = lerp2(155, 56, (i + 1) / 5);
        return (
          <g key={i} stroke={S.ink} strokeWidth={ow * 0.85}>
            <line x1={-w0} y1={y0} x2={w0} y2={y0} />
            <line x1={-w0} y1={y0} x2={w1} y2={y1} />
            <line x1={w0} y1={y0} x2={-w1} y2={y1} />
          </g>
        );
      })}
      {/* Plataforma superior i parabòlica */}
      <rect x={-76} y={-685} width={152} height={28} rx={8} fill="#5D6670" {...st(ow * 0.8)} />
      <g transform={`translate(0 -745) rotate(${dishTilt})`}>
        <path d="M -150 -80 Q 0 50 150 -80 Q 0 -10 -150 -80 Z" fill="#B8C2CC" {...st(ow)} />
        <path d="M -145 -78 Q 0 15 145 -78" fill="none" stroke="#8C96A2" strokeWidth={ow * 0.7} />
        <line x1={0} y1={-38} x2={0} y2={-130} stroke={S.ink} strokeWidth={ow * 1.1} />
        <circle cx={0} cy={-138} r={18} fill="#00F5D4" {...st(ow * 0.7)} />
        {/* Ones de ràdar emeses */}
        {pulse > 0 ? [0, 1, 2].map((i) => {
          const ph = (t * 1.4 + i / 3) % 1;
          const r = 45 + ph * 170;
          return <path key={i} d={`M ${-r * 0.72} ${-138 - r * 0.65} A ${r} ${r} 0 0 1 ${r * 0.72} ${-138 - r * 0.65}`} fill="none" stroke="#00F5D4" strokeWidth={ow * 0.9} strokeLinecap="round" opacity={(1 - ph) * pulse} />;
        }) : null}
      </g>
    </g>
  );
};

/** Autobús clàssic de 10-12 metres en vista lateral cartoon. */
const Autobus: React.FC<PD> = ({ow, t, color, value, label}) => {
  const spin = t * (value || 0.6) * 420;
  return (
    <g>
      {/* Cos de l'autobús */}
      <rect x={-480} y={-340} width={960} height={275} rx={36} fill={color} {...st(ow)} />
      {/* Franja crema */}
      <rect x={-476} y={-195} width={952} height={44} fill="#F7EBD2" />
      <rect x={-480} y={-340} width={960} height={275} rx={36} fill="none" {...st(ow)} />
      {/* Finestres */}
      {Array.from({length: 6}, (_, i) => (
        <g key={i}>
          <rect x={-435 + i * 145} y={-305} width={118} height={96} rx={14} fill="#BFE3FF" {...st(ow * 0.8)} />
          <path d={`M ${-418 + i * 145} -224 L ${-388 + i * 145} -290`} stroke="#FFFFFF" strokeWidth={10} opacity={0.55} strokeLinecap="round" />
        </g>
      ))}
      {/* Far davanter i para-xocs */}
      <rect x={442} y={-148} width={38} height={36} rx={10} fill="#FFE58F" {...st(ow * 0.7)} />
      <rect x={-495} y={-105} width={45} height={30} rx={8} fill="#AEB5BF" {...st(ow * 0.7)} />
      <rect x={450} y={-105} width={48} height={30} rx={8} fill="#AEB5BF" {...st(ow * 0.7)} />
      {/* Rodes */}
      {[-290, 290].map((x, i) => (
        <g key={i} transform={`translate(${x} -68) rotate(${spin})`}>
          <circle r={68} fill="#22252B" {...st(ow)} />
          <circle r={32} fill="#C9CED6" stroke={S.ink} strokeWidth={ow * 0.6} />
          <path d="M -28 0 L 28 0 M 0 -28 L 0 28" stroke="#6E7682" strokeWidth={7} />
        </g>
      ))}
      {label ? <text x={0} y={-370} textAnchor="middle" fontFamily={MONO2} fontWeight={900} fontSize={48} fill="#F59E0B">{label}</text> : null}
    </g>
  );
};

/** Avió de caça militar tipus Spitfire (Segona Guerra Mundial). `variant="radar"` il·lumina el morro. */
const AvioMilitar: React.FC<PD> = ({ow, t, color, variant}) => {
  const propY = Math.sin(t * 48) * 110;
  const radar = variant === "radar";
  return (
    <g transform="translate(0 -160)">
      {/* Cua vertical */}
      <path d="M -370 -10 L -420 -135 L -335 -135 L -285 -22 Z" fill={shade(color, 0.14)} {...st(ow)} />
      {/* Fuselatge */}
      <path d="M -385 18 Q -240 -52 120 -58 L 350 -24 Q 405 -10 398 16 Q 385 48 310 54 L -340 42 Q -385 36 -385 18 Z" fill={color} {...st(ow)} />
      {/* Franja de panxa clara */}
      <path d="M -340 42 L 310 54 Q 355 46 375 30 L -360 22 Z" fill="#C4CEB8" opacity={0.65} />
      {/* Cabina de vidre */}
      <path d="M -75 -48 Q -20 -122 85 -106 Q 135 -96 155 -54 Z" fill="#8ED6FF" {...st(ow * 0.9)} />
      <path d="M 10 -106 L 15 -54 M 75 -102 L 80 -54" stroke={S.ink} strokeWidth={ow * 0.7} />
      {/* Ala inferior en perspectiva */}
      <path d="M -25 22 L 175 18 L 115 95 L -85 78 Z" fill={shade(color, 0.12)} {...st(ow)} />
      {/* Escarapel·la RAF */}
      <circle cx={-165} cy={0} r={34} fill="#2B5298" stroke={S.ink} strokeWidth={ow * 0.55} />
      <circle cx={-165} cy={0} r={21} fill="#FFFFFF" />
      <circle cx={-165} cy={0} r={10} fill="#D93B3B" />
      {/* Morro / con del ràdar */}
      {radar ? (
        <g>
          <ellipse cx={355} cy={8} rx={58} ry={44} fill="#00F5D4" opacity={0.28 + 0.18 * Math.sin(t * 10)} />
          <path d="M 330 -30 L 398 8 L 330 46 Z" fill="#00F5D4" opacity={0.8} {...st(ow * 0.7)} />
        </g>
      ) : null}
      {/* Hèlix girant */}
      <ellipse cx={412} cy={8} rx={12} ry={Math.max(24, Math.abs(propY))} fill="#DCE2E8" opacity={0.75} stroke={S.ink} strokeWidth={ow * 0.6} />
      <path d="M 392 -8 L 424 8 L 392 24 Z" fill="#D93B3B" {...st(ow * 0.7)} />
    </g>
  );
};

/** Magnetró de cavitat de coure amb cavitats resonants i pols de microones. */
const Magnetro: React.FC<PD> = ({ow, t, value, color}) => {
  const glow = clamp2(value || 0.85);
  const pulse = 0.65 + 0.35 * Math.sin(t * 14);
  return (
    <g transform="translate(0 -230)">
      {/* Aletes de refrigeració */}
      {[-150, -90, -30, 30, 90, 150].map((y, i) => (
        <rect key={i} x={-230} y={y - 12} width={460} height={24} rx={8} fill="#7B8694" {...st(ow * 0.7)} />
      ))}
      {/* Cos cilíndric de coure */}
      <circle r={195} fill={color} {...st(ow * 1.1)} />
      <circle r={168} fill={shade(color, 0.12)} stroke={S.ink} strokeWidth={ow * 0.6} />
      {/* 8 cavitats resonants circulars */}
      {Array.from({length: 8}, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + t * 0.35;
        const cx = Math.cos(a) * 112;
        const cy = Math.sin(a) * 112;
        return (
          <g key={i}>
            <line x1={Math.cos(a) * 44} y1={Math.sin(a) * 44} x2={Math.cos(a) * 90} y2={Math.sin(a) * 90} stroke="#1B1F2A" strokeWidth={18} />
            <circle cx={cx} cy={cy} r={30} fill="#161D2E" stroke={S.ink} strokeWidth={ow * 0.65} />
            {glow > 0 ? <circle cx={cx} cy={cy} r={16} fill="#00F5D4" opacity={0.45 * glow * pulse} /> : null}
          </g>
        );
      })}
      {/* Càtode central */}
      <circle r={52} fill="#161D2E" stroke={S.ink} strokeWidth={ow * 0.8} />
      <circle r={24} fill="#F59E0B" opacity={0.85 + 0.15 * pulse} />
      {/* Guia d'ones de sortida a la dreta */}
      <path d="M 188 -42 L 265 -68 L 265 68 L 188 42 Z" fill={shade(color, 0.08)} {...st(ow * 0.9)} />
      {glow > 0 ? [0, 1, 2].map((i) => {
        const ph = (t * 2 + i / 3) % 1;
        const x = 275 + ph * 110;
        return <path key={i} d={`M ${x} ${-42 - ph * 34} Q ${x + 28} 0 ${x} ${42 + ph * 34}`} fill="none" stroke="#00F5D4" strokeWidth={ow} strokeLinecap="round" opacity={(1 - ph) * glow} />;
      }) : null}
    </g>
  );
};

/** Xocolatina mig embolicada que es fon i degota (`value` = quantitat de fusió 0..1). */
const Xocolatina: React.FC<PD> = ({ow, t, value, color}) => {
  const melt = clamp2(value || 0.85);
  const drip1 = (t * 70) % 95;
  const drip2 = (t * 55 + 45) % 85;
  return (
    <g>
      {/* Part superior de xocolata amb cacauets */}
      <rect x={-115} y={-410} width={230} height={240} rx={22} fill={color} {...st(ow)} />
      {/* Quadrícules de xocolata */}
      <line x1={0} y1={-406} x2={0} y2={-175} stroke={shade(color, 0.25)} strokeWidth={ow * 0.8} />
      <line x1={-112} y1={-330} x2={112} y2={-330} stroke={shade(color, 0.25)} strokeWidth={ow * 0.8} />
      <line x1={-112} y1={-250} x2={112} y2={-250} stroke={shade(color, 0.25)} strokeWidth={ow * 0.8} />
      {/* Cacauets daurats dins la xocolata */}
      {[[-55, -368], [48, -362], [-42, -288], [58, -284], [-62, -214], [38, -210]].map(([cx, cy], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx={18} ry={11} fill="#D9A05B" stroke={shade(color, 0.35)} strokeWidth={ow * 0.45} transform={`rotate(${i * 22 - 30} ${cx} ${cy})`} />
      ))}
      {/* Degoteig de xocolata fosa */}
      {melt > 0 ? (
        <g>
          <path d={`M -112 -220 Q -92 ${-120 - melt * 10} -72 -210 Q -48 ${-95 - melt * 24} -22 -205 Q 15 ${-85 - melt * 32} 42 -210 Q 76 ${-115 - melt * 18} 112 -215 L 112 -250 L -112 -250 Z`} fill={color} {...st(ow * 0.7)} />
          <ellipse cx={-48} cy={-110 + drip1 * melt} rx={12} ry={18} fill={color} {...st(ow * 0.6)} />
          <ellipse cx={28} cy={-95 + drip2 * melt} rx={10} ry={15} fill={color} {...st(ow * 0.6)} />
          {/* Ones de calor */}
          {[-60, 0, 60].map((x, i) => (
            <path key={i} d={`M ${x} -430 q ${Math.sin(t * 5 + i) * 16} -36 0 -72`} fill="none" stroke="#F59E0B" strokeWidth={ow * 0.85} strokeLinecap="round" opacity={0.7 * melt} />
          ))}
        </g>
      ) : null}
      {/* Embolcall vermell/daurat */}
      <path d="M -126 -205 L -80 -175 L -32 -208 L 16 -172 L 68 -206 L 126 -180 L 122 0 L -122 0 Z" fill="#D93B3B" {...st(ow)} />
      <rect x={-122} y={-95} width={244} height={44} fill="#F5C542" stroke={S.ink} strokeWidth={ow * 0.6} />
      <text x={0} y={-62} textAnchor="middle" fontFamily={STORY_FONT} fontWeight={900} fontSize={32} fill={S.ink}>CHOCO</text>
    </g>
  );
};

/** Crispetes esclatant (`value` = activitat d'esclat 0..1; `variant="burnt"` afegeix fum fosc). */
const Crispetes: React.FC<PD> = ({ow, t, value, variant}) => {
  const pop = clamp2(value || 1);
  const burnt = variant === "burnt";
  const puff = (x: number, y: number, s: number, key: number | string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={-16} cy={4} r={22} fill={burnt ? "#7A6A58" : "#FFF8DC"} {...st(ow * 0.7)} />
      <circle cx={16} cy={4} r={22} fill={burnt ? "#6B5B4A" : "#FFF3B8"} {...st(ow * 0.7)} />
      <circle cx={0} cy={-14} r={24} fill={burnt ? "#5B4D3E" : "#FFFFFF"} {...st(ow * 0.7)} />
      <circle cx={0} cy={12} r={16} fill={burnt ? "#473B2E" : "#F5C542"} />
    </g>
  );
  return (
    <g>
      {/* Crispetes saltant amunt */}
      {pop > 0 ? Array.from({length: 7}, (_, i) => {
        const ph = (t * (1.2 + (i % 3) * 0.35) + i * 0.19) % 1;
        const px = (i - 3) * 68 + Math.sin(ph * Math.PI * 2 + i) * 24;
        const py = -290 - Math.sin(ph * Math.PI) * 260 * pop;
        const sc = (0.55 + 0.45 * Math.sin(ph * Math.PI)) * (0.7 + (i % 2) * 0.25);
        return puff(px, py, sc, `fly-${i}`);
      }) : null}
      {/* Fum si variant="burnt" */}
      {burnt ? [0, 1, 2, 3].map((i) => {
        const ph = (t * 0.7 + i * 0.25) % 1;
        return <circle key={`sm-${i}`} cx={-60 + i * 42 + Math.sin(t * 3 + i) * 22} cy={-340 - ph * 260} r={34 + ph * 45} fill="#2A2F3A" opacity={(1 - ph) * 0.55} />;
      }) : null}
      {/* Muntanya de crispetes al cubell */}
      {[[-95, -275, 1.0], [-30, -305, 1.1], [45, -295, 1.05], [105, -270, 0.95], [0, -265, 1.15]].map(([x, y, s], i) => puff(x, y, s, `top-${i}`))}
      {/* Cubell ratllat vermell i blanc */}
      <path d="M -150 -260 L 150 -260 L 118 0 L -118 0 Z" fill="#FFFFFF" {...st(ow)} />
      <path d="M -112 -260 L -60 -260 L -48 0 L -88 0 Z M 0 -260 L 52 -260 L 40 0 L 0 0 Z M 102 -260 L 146 -260 L 116 0 L 82 0 Z" fill="#E0474C" />
      <path d="M -150 -260 L 150 -260 L 118 0 L -118 0 Z" fill="none" {...st(ow)} />
      <rect x={-162} y={-278} width={324} height={28} rx={12} fill="#F5C542" {...st(ow * 0.85)} />
    </g>
  );
};

// ───────────── GTA 6 AIGUA · NOUS OBJECTES ─────────────
/** Aerolliscador (airboat) dels Everglades amb gran hèlix posterior i escuma. */
const Aerolliscador: React.FC<PD> = ({ow, t, value, color}) => {
  const bob = Math.sin(t * 5.2) * 8;
  const propSpin = Math.sin(t * 42) * 95;
  const spray = clamp2(value || 0.85);
  return (
    <g transform={`translate(0 ${bob})`}>
      {/* Escuma i rastre a la popa */}
      {spray > 0 ? (
        <g opacity={0.78 * spray}>
          <path d={`M -250 -10 Q -360 ${-28 + Math.sin(t * 14) * 10} -460 -6`} fill="none" stroke="#E0FBFF" strokeWidth={18} strokeLinecap="round" />
          <path d={`M -240 6 Q -340 ${24 - Math.sin(t * 12) * 10} -430 14`} fill="none" stroke="#8CEEFF" strokeWidth={12} strokeLinecap="round" />
          {[0, 1, 2, 3].map((i) => {
            const ph = (t * 2.2 + i * 0.25) % 1;
            return <circle key={i} cx={-260 - ph * 160} cy={-16 - Math.sin(ph * Math.PI) * 48 + (i % 2) * 16} r={10 * (1 - ph * 0.5)} fill="#FFFFFF" opacity={1 - ph} />;
          })}
        </g>
      ) : null}
      {/* Gàbia protectora posterior i hèlix */}
      <circle cx={-165} cy={-195} r={118} fill="#1E293B" fillOpacity={0.28} stroke={S.ink} strokeWidth={ow * 1.1} />
      <circle cx={-165} cy={-195} r={80} fill="none" stroke="#64748B" strokeWidth={ow * 0.55} />
      <path d="M -283 -195 H -47 M -165 -313 V -77" stroke="#64748B" strokeWidth={ow * 0.5} />
      {/* Hèlix girant */}
      <ellipse cx={-165} cy={-195} rx={14} ry={Math.max(26, Math.abs(propSpin))} fill="#F59E0B" {...st(ow * 0.65)} />
      <circle cx={-165} cy={-195} r={22} fill="#334155" {...st(ow * 0.75)} />
      {/* Timons posteriors */}
      <rect x={-246} y={-255} width={28} height={120} rx={8} fill="#E0474C" {...st(ow * 0.8)} />
      {/* Bastidor i seient elevat */}
      <path d="M -95 -62 L -75 -175 L 25 -175 L 45 -62" fill="none" stroke="#475569" strokeWidth={ow * 1.3} strokeLinecap="round" />
      <rect x={-72} y={-215} width={92} height={46} rx={12} fill="#2B303A" {...st(ow * 0.85)} />
      <rect x={-76} y={-280} width={28} height={74} rx={10} fill="#2B303A" {...st(ow * 0.85)} />
      {/* Palanca de direcció */}
      <line x1={38} y1={-155} x2={72} y2={-218} stroke={S.ink} strokeWidth={ow * 0.9} strokeLinecap="round" />
      <circle cx={75} cy={-222} r={11} fill="#F59E0B" {...st(ow * 0.55)} />
      {/* Casc pla d'alumini */}
      <path d="M -255 -62 L 235 -62 Q 295 -62 325 -18 L 280 0 L -240 0 Z" fill={color} {...st(ow * 1.1)} />
      {/* Franja esportiva taronja/cian */}
      <path d="M -242 -36 L 266 -36 L 288 -16 L -246 -16 Z" fill="#F59E0B" />
      {/* Focus davanter */}
      <rect x={228} y={-90} width={38} height={28} rx={8} fill="#FFE999" {...st(ow * 0.7)} />
    </g>
  );
};

/** Consola de videojocs moderna vertical (`variant="overheat"` posa LEDs vermells i tremolor). */
const Consola: React.FC<PD> = ({ow, t, value, color, variant}) => {
  const hot = variant === "overheat";
  const shake = hot ? Math.sin(t * 58) * 6 : 0;
  const led = hot ? "#FF3B5C" : "#00F5D4";
  const pulse = 0.65 + 0.35 * Math.sin(t * (hot ? 18 : 4));
  return (
    <g transform={`translate(${shake} 0)`}>
      {/* Base negra */}
      <ellipse cx={0} cy={-6} rx={138} ry={22} fill="#181C24" {...st(ow * 0.9)} />
      {/* Nucli negre brillant */}
      <rect x={-72} y={-445} width={144} height={435} rx={22} fill="#1E2430" {...st(ow)} />
      {/* Plaques laterals corbades estil next-gen */}
      <path d="M -112 -465 Q -56 -440 -52 -360 L -52 -14 L -108 -14 Q -122 -240 -112 -465 Z" fill={color} {...st(ow)} />
      <path d="M 112 -465 Q 56 -440 52 -360 L 52 -14 L 108 -14 Q 122 -240 112 -465 Z" fill={color} {...st(ow)} />
      {/* Tires LED neó */}
      <line x1={-56} y1={-410} x2={-56} y2={-95} stroke={led} strokeWidth={10} strokeLinecap="round" opacity={0.7 + 0.3 * pulse} />
      <line x1={56} y1={-410} x2={56} y2={-95} stroke={led} strokeWidth={10} strokeLinecap="round" opacity={0.7 + 0.3 * pulse} />
      {/* Ranura de disc */}
      <rect x={68} y={-230} width={10} height={125} rx={5} fill="#0F172A" />
      {/* Fum si s'escalfa */}
      {hot || value > 0.5 ? [0, 1, 2].map((i) => {
        const ph = (t * 1.2 + i * 0.33) % 1;
        return <circle key={i} cx={-35 + i * 36 + Math.sin(t * 5 + i) * 16} cy={-475 - ph * 140} r={22 + ph * 34} fill={hot ? "#FF5C77" : "#94A3B8"} opacity={(1 - ph) * 0.55} />;
      }) : null}
      {/* Comandament al costat dret */}
      <g transform="translate(155 -48)">
        <path d="M -68 -24 Q -52 -58 0 -54 Q 52 -58 68 -24 L 84 26 Q 74 52 44 36 L 24 12 L -24 12 L -44 36 Q -74 52 -84 26 Z" fill={color} {...st(ow * 0.85)} />
        <rect x={-26} y={-40} width={52} height={30} rx={8} fill="#1E2430" />
        <circle cx={-38} cy={-16} r={10} fill="#1E2430" />
        <circle cx={38} cy={-16} r={10} fill={led} />
      </g>
    </g>
  );
};

/** Full d'examen de Física de Selectivitat (PAU) amb ona sinusoïdal i segell vermell. */
const Examen: React.FC<PD> = ({ow, t, label, color}) => {
  const pulse = 0.85 + 0.15 * Math.sin(t * 6);
  return (
    <g transform="rotate(-4)">
      {/* Ombra del paper */}
      <rect x={-172} y={-452} width={356} height={460} rx={18} fill="#000000" opacity={0.22} />
      {/* Full principal */}
      <rect x={-180} y={-462} width={356} height={460} rx={18} fill={color} {...st(ow)} />
      {/* Capçalera PAU */}
      <rect x={-152} y={-434} width={300} height={54} rx={10} fill="#1E293B" />
      <text x={-2} y={-397} textAnchor="middle" fontFamily={MONO2} fontWeight={900} fontSize={28} fill="#00F5D4">PAU · FÍSICA</text>
      {/* Línies de text de l'enunciat */}
      {[-345, -315, -285].map((y, i) => (
        <rect key={i} x={-146} y={y} width={i === 2 ? 200 : 284} height={12} rx={6} fill="#94A3B8" />
      ))}
      {/* Mini gràfica d'ona harmònica */}
      <rect x={-146} y={-250} width={284} height={112} rx={12} fill="#0F172A" stroke={S.ink} strokeWidth={ow * 0.6} />
      <line x1={-130} y1={-194} x2={122} y2={-194} stroke="#475569" strokeWidth={3} strokeDasharray="8 6" />
      <path d="M -130 -194 Q -96 -246 -62 -194 T 6 -194 T 74 -194 T 122 -194" fill="none" stroke="#00F5D4" strokeWidth={6} strokeLinecap="round" />
      {/* Opcions A B C */}
      {[-108, -72, -36].map((y, i) => (
        <g key={i}>
          <circle cx={-132} cy={y} r={11} fill={i === 1 ? "#00F5D4" : "none"} stroke={S.ink} strokeWidth={ow * 0.55} />
          <rect x={-106} y={y - 6} width={170 + (i % 2) * 50} height={12} rx={6} fill="#64748B" />
        </g>
      ))}
      {/* Segell vermell SELECTIVITAT */}
      <g transform={`translate(28 -110) rotate(-16) scale(${pulse})`}>
        <rect x={-148} y={-40} width={296} height={74} rx={12} fill="#FF3B5C" fillOpacity={0.14} stroke="#FF3B5C" strokeWidth={ow * 1.05} />
        <text x={0} y={10} textAnchor="middle" fontFamily={MONO2} fontWeight={900} fontSize={34} fill="#FF3B5C">{label ?? "SELECTIVITAT"}</text>
      </g>
    </g>
  );
};

export const PROPS: Record<PropKind, React.FC<PD>> = {
  phone: Phone, laptop: Laptop, desk: Desk, glass: Glass, pot: Pot, calculator: Calculator, whiteboard: Whiteboard,
  clock: ClockP, car: Car, ball: Ball, ladder: Ladder, sign: Sign, money: Money, fire: Fire, bulb: Bulb, book: Book, coffee: Coffee,
  microones: Microones, forqueta: Forqueta, cullera: Cullera,
  llauna: Llauna, bacteri: Bacteri, "antena-radar": AntenaRadar, autobus: Autobus, "avio-militar": AvioMilitar,
  magnetro: Magnetro, xocolatina: Xocolatina, crispetes: Crispetes,
  aerolliscador: Aerolliscador, consola: Consola, examen: Examen,
};

const DEFAULT_COLOR: Partial<Record<PropKind, string>> = {
  phone: "#3ED1C1", laptop: "#2B3550", desk: "#2E3A6A", glass: "#3E9BFF", car: S.cloth.red, ball: S.cloth.orange, sign: S.cloth.red, book: S.cloth.blue,
  microones: "#FFE9A8", llauna: "#E03A3E", bacteri: "#2EE59D", "antena-radar": "#94A3B8", autobus: "#E0474C",
  "avio-militar": "#5E6E46", magnetro: "#D47A42", xocolatina: "#5B3420", crispetes: "#FFF8DC",
  aerolliscador: "#4D6B53", consola: "#F1F5F9", examen: "#FFFDF5",
};

/**
 * Objecte gran. `value` 0..1 = paràmetre propi (nivell del got, intensitat del foc, bombeta encesa, gir de rodes…).
 * `children` = contingut HTML a la pantalla (phone/laptop/whiteboard).
 */
export const Prop: React.FC<{
  c: Clk; kind: PropKind; x?: number; y?: number; scale?: number; rotate?: number; value?: number; label?: string; color?: string;
  from?: number; until?: number; children?: React.ReactNode; opacity?: number; variant?: string;
}> = ({c, kind, x = W2 / 2, y = 1480, scale = 1, rotate = 0, value = 0, label, color, from = -1, until = Infinity, children, opacity = 1, variant}) => {
  const vis = win2(c.t, from, until, 0, 0.25);
  if (vis <= 0) return null;
  const e = from > 0 ? clamp2(sp2(c, from, {damping: 12, stiffness: 160})) : 1;
  const Cmp = PROPS[kind];
  const ow = Math.max(2, 6.5 / scale);
  return (
    <svg width={W2} height={H2} style={{position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none", opacity: vis * opacity}}>
      <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale * (0.5 + 0.5 * e)})`}>
        <Cmp t={c.t} value={value} label={label} variant={variant} color={color ?? DEFAULT_COLOR[kind] ?? S.cloth.blue} ow={ow}>{children}</Cmp>
      </g>
    </svg>
  );
};

// ───────────────────────────── TARGETES UI GRANS ─────────────────────────────
/** Targeta tipus "TU PREGUNTA ¿?" (etiqueta petita mono + contingut gran), vora de color. */
export const LabelCard: React.FC<{c: Clk; at: number; until?: number; x: number; y: number; label: string; children: React.ReactNode; color?: string; w?: number}> = ({
  c, at, until = Infinity, x, y, label, children, color = "#F5A524", w = 380,
}) => {
  const o = win2(c.t, at, until, 0.15, 0.25);
  if (o <= 0) return null;
  const s = clamp2(sp2(c, at, {damping: 13, stiffness: 170}));
  return (
    <div style={{position: "absolute", left: x, top: y, width: w, transform: `translate(-50%,-50%) scale(${0.7 + 0.3 * s})`, opacity: o,
      background: "rgba(12,14,24,0.92)", border: `5px solid ${color}`, borderRadius: 28, padding: "18px 26px", boxShadow: `0 12px 40px rgba(0,0,0,0.45), 0 0 30px ${color}44`}}>
      <div style={{fontFamily: MONO2, fontSize: 24, letterSpacing: 4, color: "#C9CED6", fontWeight: 700}}>{label}</div>
      <div style={{fontFamily: STORY_FONT, fontSize: 64, fontWeight: 800, color: "#FFFFFF", marginTop: 6, display: "flex", alignItems: "center", gap: 18}}>{children}</div>
    </div>
  );
};

/** Badge estadística: icona/emoji + número gran + peu ("700 còpies"). */
export const StatBadge: React.FC<{c: Clk; at: number; until?: number; x: number; y: number; value: string; caption?: string; icon?: React.ReactNode; color?: string}> = ({
  c, at, until = Infinity, x, y, value, caption, icon, color = "#FFFFFF",
}) => {
  const o = win2(c.t, at, until, 0.12, 0.25);
  if (o <= 0) return null;
  const s = clamp2(sp2(c, at, {damping: 11, stiffness: 180}));
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * s})`, opacity: o, display: "flex", alignItems: "center", gap: 22}}>
      {icon ? <div style={{fontSize: 90, lineHeight: 1}}>{icon}</div> : null}
      <div style={{display: "flex", flexDirection: "column", alignItems: "flex-end"}}>
        <div style={{fontFamily: MONO2, fontSize: 120, fontWeight: 800, color, lineHeight: 1, textShadow: "0 6px 20px rgba(0,0,0,0.55)"}}>{value}</div>
        {caption ? <div style={{fontFamily: STORY_FONT, fontSize: 40, fontWeight: 600, color: "#B9B4F0"}}>{caption}</div> : null}
      </div>
    </div>
  );
};

/** Pastilla amb text (p. ex. "Avisar a un humà · 0") estil botó UI gran. */
export const PillButton: React.FC<{c: Clk; at: number; until?: number; x: number; y: number; text: string; right?: string; icon?: React.ReactNode; color?: string; w?: number}> = ({
  c, at, until = Infinity, x, y, text, right, icon, color = "#8FA3FF", w = 620,
}) => {
  const o = win2(c.t, at, until, 0.15, 0.25);
  if (o <= 0) return null;
  const s = clamp2(sp2(c, at));
  return (
    <div style={{position: "absolute", left: x, top: y, width: w, transform: `translate(-50%,-50%) translateY(${(1 - s) * 40}px)`, opacity: o,
      display: "flex", alignItems: "center", gap: 20, padding: "22px 30px", borderRadius: 60, background: "rgba(22,28,58,0.92)", border: "3px solid rgba(143,163,255,0.45)"}}>
      {icon ? <div style={{fontSize: 48}}>{icon}</div> : null}
      <div style={{flex: 1, fontFamily: STORY_FONT, fontSize: 44, fontWeight: 700, color}}>{text}</div>
      {right ? <div style={{fontFamily: MONO2, fontSize: 40, fontWeight: 800, color: "#FFFFFF", background: "rgba(255,255,255,0.12)", borderRadius: 30, padding: "4px 18px"}}>{right}</div> : null}
    </div>
  );
};

/** Taula amb rètol frontal tipus "INGENIERO" (personatge darrere). */
export const NameplateDesk: React.FC<{c: Clk; x?: number; y?: number; label: string; scale?: number; color?: string; from?: number}> = ({c, x = W2 / 2, y = 1500, label, scale = 1, color, from}) => (
  <Prop c={c} kind="desk" x={x} y={y} scale={scale} label={label} color={color} from={from} />
);
