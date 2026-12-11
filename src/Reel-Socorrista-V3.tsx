/** Reel-Socorrista-V3 (V2 + correccions: corre sobre l'arena, nedant tapat per l'aigua, sense cabra neó): el socorrista i la llum (Snell + Fermat). Estètica v2 a pantalla completa, bucle perfecte. */
import React, {useMemo} from "react";
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {Trail} from "@remotion/motion-blur";
import {evolvePath, getLength, getPointAtLength, interpolatePath} from "@remotion/paths";
import type {MathReelProps} from "./lib/types";
import {
  useReel, C, MONO, W, H, clamp, lerp, prog, sp, win, fmt, easeOutCubic, easeInCubic, easeInOutCubic, mixHex, reactPulse,
  Glows, fx, Tex, FormulaBox, Odometer, Character, CabraCTA, Prop, StoryScene, MathScene, Captions, BigStatement, Flash, ReelStageV2,
  type Ctx, type Sfx, type ExprKey, type Expression, type CharacterKind, type BodyState,
} from "./lib/reelKit";

// ───────────── claus temporals (temps reals de timestamps.json) ─────────────
const KEY_SPEC = {
  ofegant: ["ofegant", 0, 0.437], instint: ["instint", 1.5, 1.7], mataria: ["mataria", 3, 3.18],
  linia: ["linia", 4.9, 5.04], recta: ["recta", 5.5, 5.7], curta: ["curta", 7, 7.2], nedant: ["nedant", 10.3, 10.48],
  perdras: ["perdr", 11.7, 11.86], vida: ["vida", 13.6, 13.84], pertant: ["per", 14.2, 14.3], cami: ["cami", 15, 15.12],
  doblega: ["doblega", 16, 16.32], vorera: ["vorera", 17.3, 17.56], bogeria: ["bogeria", 19, 19.2], llum: ["llum", 19.8, 19.92],
  laser: ["laser", 23.3, 23.52], frena: ["frena", 24.5, 24.74], torca: ["tor", 25.8, 26.0], casual: ["casual", 27.7, 27.94],
  snell: ["snell", 29.4, 29.59], trepitja: ["trepitja", 30.7, 30.94], vertical: ["vertical", 33, 33.285], fermat: ["fermat", 36.2, 36.4],
  curt: ["curt", 38.3, 38.42], rapid: ["rapid", 40, 40.14], volat: ["volat", 41, 41.18], like: ["like", 41.8, 42.02],
  segueix: ["segueix", 42.3, 42.48], instintFi: ["instint", 44.3, 44.5], quan: ["quan", 46.4, 46.58],
} as const;
const KEYWORDS = new Set(["ofegant", "instint", "mataria", "recta", "curta", "nedant", "vida", "tant", "guanyador", "doblega", "vorera",
  "bogeria", "llum", "làser", "torça", "snell", "fermat", "curt", "ràpid", "like", "segueix-me", "quan"]);
type Keys = Record<keyof typeof KEY_SPEC & string, number>;
type Cx = Ctx<Keys>;

/** Inici de cada pla (s) segons storyboard/timestamps; `end` = final del vídeo (la cua la talla Root). */
const P = {p1: 0, p2: 0.83, p3: 1.4, p4: 2.2, p5: 2.9, p6: 3.78, p7: 5.04, p8: 8.18, p9: 10.24, p10: 10.94, p11: 13.12, p12: 14.3,
  p13: 18.4, p14: 19.76, p15: 26.66, p16: 29.1, p17: 33.8, p18: 36.4, p19: 36.94, p20: 40.74, p21: 41.72, end: 48} as const;

// SFX: només banc sfx/soft, vol ≤ 0.6, sense shepardRiser/accelClicks. 17 SFX de l'storyboard.
const buildSfx = (K: Keys): Sfx[] => [
  {file: "impact", at: K.ofegant, vol: 0.6}, {file: "alert", at: K.instint, vol: 0.4},
  {file: "swipe", at: K.linia, vol: 0.5}, {file: "click", at: K.recta, vol: 0.5},
  {file: "whoosh", at: K.nedant, vol: 0.55, rate: 0.8}, {file: "alert", at: K.vida, vol: 0.4},
  {file: "swipe", at: K.pertant, vol: 0.5}, {file: "whoosh", at: K.doblega, vol: 0.5},
  {file: "pop", at: K.llum, vol: 0.5}, {file: "click", at: K.laser, vol: 0.5, rate: 1.3},
  {file: "whoosh", at: K.torca, vol: 0.5, rate: 1.2}, {file: "pop", at: K.snell, vol: 0.5},
  {file: "impact", at: K.fermat, vol: 0.6}, {file: "whoosh", at: K.rapid, vol: 0.5},
  {file: "pop", at: K.like, vol: 0.5}, {file: "click", at: K.segueix, vol: 0.5},
  {file: "whoosh", at: K.quan, vol: 0.3, rate: 0.7},
];

// ───────────── helpers ─────────────
type Pt = {x: number; y: number};
const GROUND = 1480;
/** P8: peus ben endins a la sorra (la vorera de la platja és a y≈1260 de món; amb la càmera de P8 GROUND queda just a l'aigua). */
const RUN_Y = 1760;
/** P9: línia de l'aigua a la cintura del socorrista (full, scale 1.15, peus a y=1250 → cintura ≈ 887). */
const SWIM_Y = 1250; const WAIST_Y = 890;
const E = (...a: Array<[number, Expression]>): ExprKey[] => a.map(([at, e]) => ({at, e}));
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Geometria de la ruta (de Reel-Socorrista): arena a l'esquerra, aigua a la dreta. */
const SHORE = 560;
const S: Pt = {x: 210, y: 1120}; // socorrista (arena)
const D: Pt = {x: 900, y: 590}; // banyista (aigua)
const KNEE: Pt = {x: SHORE, y: 705}; // colze òptim (Fermat)
const BLUE = `M${S.x} ${S.y} L${D.x} ${D.y}`;
const AMBER = `M${S.x} ${S.y} L${KNEE.x} ${KNEE.y} L${D.x} ${D.y}`;
const L_BLUE = getLength(BLUE);
const L_AMB = getLength(AMBER);
const FS_B = (SHORE - S.x) / (D.x - S.x); // fracció de ruta blava feta a l'arena
const FS_A = Math.hypot(KNEE.x - S.x, KNEE.y - S.y) / L_AMB;
const US_B = 0.255; const US_A = 0.335; // fracció de temps a l'arena (arena ~3x més ràpida)
const TA = 1.2; const TB = 1.9; const SIMK = 2.4 / (TB - TA); // duel: la groga guanya 2,4 s [COMPROBAR]
const pt = (d: string, s: number): Pt => getPointAtLength(d, s) ?? {x: 0, y: 0};
const at = (d: string, len: number, k: number): Pt => pt(d, len * clamp(k));
/** Progrés d'arc: ràpid fins a la vorera (fs, en us del temps) i lent a l'aigua. */
const raceK = (u: number, fs: number, us: number) => { const v = clamp(u); return v < us ? fs * (v / us) : fs + (1 - fs) * ((v - us) / (1 - us)); };

/** Fa que els fills llegeixin el temps del frame actual (necessari dins de <Trail>, que congela frames). */
const Live: React.FC<{c: Cx; children: (cc: Cx) => React.ReactNode}> = ({c, children}) => {
  const f = useCurrentFrame();
  return <>{children({...c, frame: f, t: f / c.fps})}</>;
};
const Streak: React.FC<{c: Cx; lag?: number; layers?: number; op?: number; children: (cc: Cx) => React.ReactNode}> = ({c, lag = 1.2, layers = 5, op = 0.4, children}) => (
  <Trail lagInFrames={lag} layers={layers} trailOpacity={op}><Live c={c}>{children}</Live></Trail>
);
const Tok: React.FC<{pos: (t: number) => Pt; color: string; from?: number; r?: number}> = ({pos, color, from = 0, r = 20}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  if (t < from) return null;
  const p = pos(t);
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
      <circle cx={p.x} cy={p.y} r={r + 12} fill={color} opacity={0.25} />
      <circle cx={p.x} cy={p.y} r={r} fill={color} stroke="#FFFFFF" strokeWidth={4} />
    </svg>
  );
};

/** Bombolles i esquitxades procedimentals (deterministes). */
const Water: React.FC<{t: number; seed?: number; cy?: number}> = ({t, seed = 0, cy = 1000}) => (
  <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
    {Array.from({length: 16}, (_, i) => {
      const h = hash(i + seed * 31); const h2 = hash(i * 3 + 7 + seed);
      const y = H - ((t * (140 + h * 180) + h2 * 2100) % 2100);
      return <circle key={i} cx={60 + h2 * 960 + Math.sin(t * 2 + i) * 14} cy={y} r={8 + h * 20} fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.7)" strokeWidth={3} />;
    })}
    {Array.from({length: 10}, (_, i) => {
      const k = (t * 1.5 + i / 10) % 1; const a = -Math.PI * (0.15 + 0.7 * hash(i + 50));
      return <circle key={`d${i}`} cx={540 + Math.cos(a) * k * 440} cy={cy + Math.sin(a) * k * 440 + k * k * 380} r={9 * (1 - k) + 2} fill="#BEE8FF" opacity={1 - k} />;
    })}
  </svg>
);

/** Insígnia circular amb la cara d'un personatge (Character framing="face" retallat en cercle). */
const Badge: React.FC<{c: Cx; x: number; y: number; kind: CharacterKind; expr: ExprKey[]; state?: BodyState; r?: number; ring: string; from: number; until?: number}> = ({
  c, x, y, kind, expr, state = "idle", r = 84, ring, from, until = Infinity,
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
const Chip: React.FC<{c: Cx; at: number; x: number; y: number; text: string; color: string; size?: number}> = ({c, at: a, x, y, text, color, size = 44}) => {
  const e = clamp(sp(c, a));
  if (e <= 0.01) return null;
  return (
    <div style={{position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * e})`, opacity: e, padding: "10px 26px", borderRadius: 18,
      background: "rgba(0,0,0,0.72)", border: `3px solid ${color}`, color, fontFamily: MONO, fontWeight: 800, fontSize: size, whiteSpace: "nowrap", boxShadow: `0 0 24px ${color}66`}}>{text}</div>
  );
};

/** Mapa zenital a pantalla completa: sorra a l'esquerra, aigua a la dreta. `children` = SVG; `html` = capes HTML. */
const ZenMap: React.FC<{c: Cx; html?: React.ReactNode; children?: React.ReactNode}> = ({c, html, children}) => {
  const t = c.t;
  const wavy = (i: number) => Array.from({length: 49}, (_, j) => `${j ? "L" : "M"}${SHORE + 90 * i + Math.sin(j * 0.5 + t * 1.5 + i * 1.7) * 12} ${j * 40}`).join(" ");
  const shore = Array.from({length: 49}, (_, j) => `${j ? "L" : "M"}${SHORE + Math.sin(j * 0.45 + t * 1.4) * 9} ${j * 40}`).join(" ");
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <Glows idPrefix="z" />
        <rect x={0} y={0} width={SHORE} height={H} fill={C.amber} opacity={0.07} />
        <rect x={SHORE} y={0} width={W - SHORE} height={H} fill="#0EA5E9" opacity={0.13} />
        {[1, 2, 3, 4].map((i) => <path key={i} d={wavy(i)} fill="none" stroke="#7DD3FC" strokeWidth={3} opacity={0.12} />)}
        <path d={shore} fill="none" stroke={C.cyan} strokeWidth={5} opacity={0.75} filter={fx("z").glow} />
        {children}
      </svg>
      <div style={{position: "absolute", left: 40, top: 1700, fontFamily: MONO, fontSize: 38, fontWeight: 800, color: C.amber, opacity: 0.8}}>ARENA · ràpid</div>
      <div style={{position: "absolute", left: SHORE + 40, top: 1700, fontFamily: MONO, fontSize: 38, fontWeight: 800, color: "#7DD3FC", opacity: 0.8}}>AIGUA · lent</div>
      {html}
    </AbsoluteFill>
  );
};
const Route: React.FC<{d: string; k: number; color: string; w?: number; op?: number}> = ({d, k, color, w = 10, op = 1}) => (
  <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={op} filter={fx("z").glow} {...evolvePath(clamp(k), d)} />
);

// ═════════════════ BLOC 1 · HOOK ═════════════════
const P1: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p1} to={P.p2} backdrop="sea" mood="cold" zoom={[1, 1.3]} punch={[c.K.ofegant]} enter="cut" exit="cut">
    <Water t={c.t} />
    <Character c={c} kind="dona" framing="face" state="drown" expr={E([0, "scared"], [c.K.ofegant, "shocked"])} />
  </StoryScene>
);
const P2: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p2} to={P.p3} backdrop="beach" enter="cut" exit="cut"
    cam={[{at: P.p2, x: 800, y: 1000, z: 1.7}, {at: P.p2 + 0.15, x: 800, y: 1000, z: 1.7}, {at: P.p3 - 0.05, x: 300, y: 1300, z: 1.25}]}>
    <Character c={c} kind="dona" framing="full" x={820} y={1010} scale={0.42} state="panic" expr={E([P.p2, "scared"], [1.1, "shocked"])} />
    <Character c={c} kind="socorrista" framing="full" x={250} y={GROUND} lookAt={{x: 820, y: 1010}} expr={E([P.p2, "surprised"], [1.2, "determined"])} />
  </StoryScene>
);
const P3: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p3} to={P.p4} backdrop="beach" mood={c.t >= c.K.instint ? "tense" : "day"} zoom={[1, 1.12]} punch={[c.K.instint]} enter="cut" exit="cut">
    <Character c={c} kind="socorrista" framing="bust" state="speak" speaking lookAt={{x: 1000, y: 700}} expr={E([P.p3, "surprised"], [c.K.instint, "determined"])} />
  </StoryScene>
);
const P4: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p4} to={P.p5} backdrop="sea" mood="cold" zoom={[1.05, 1.25]} enter="cut" exit="cut">
    <Water t={c.t} seed={2} />
    <Character c={c} kind="dona" framing="face" state="panic" expr={E([P.p4, "scared"], [2.5, "shocked"])} />
  </StoryScene>
);
const P5: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p5} to={P.p6} backdrop="beach" zoom={[1, 1.15]} punch={[c.K.mataria]} enter="cut" exit="cut">
    <Character c={c} kind="socorrista" framing="face" state="speak" speaking expr={E([P.p5, "shocked"], [3.4, "scared"])} />
  </StoryScene>
);

// ═════════════════ BLOC 2 · TENSIÓ ═════════════════
const Thought: React.FC<{c: Cx; at: number}> = ({c, at: a}) => {
  const e = clamp(sp(c, a));
  if (e <= 0.01) return null;
  const arrow = "M60 160 L300 70";
  const k = clamp(sp(c, a + 0.25));
  return (
    <div style={{position: "absolute", left: 600, top: 560, width: 380, height: 230, transform: `scale(${0.5 + 0.5 * e})`, background: "#FFFFFF", border: "6px solid #2A1A12", borderRadius: 90, boxShadow: "0 12px 30px rgba(0,0,0,0.35)"}}>
      <svg width={368} height={218} style={{position: "absolute", inset: 0}}>
        <path d={arrow} stroke="#2A1A12" strokeWidth={14} strokeLinecap="round" fill="none" {...evolvePath(k, arrow)} />
        {k > 0.9 ? <path d="M262 52 L302 68 L282 108" stroke="#2A1A12" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      </svg>
    </div>
  );
};
const P6: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p6} to={P.p7} backdrop="beach" mood="warm" zoom={[1, 1.1]} enter="cut" exit="zoom">
    <Character c={c} kind="socorrista" framing="bust" x={400} state="think" speaking expr={E([P.p6, "thinking"], [4.4, "skeptical"])} />
    <Thought c={c} at={4.3} />
  </StoryScene>
);
// P7 · zenital: ruta blava recta
const P7: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  const k = clamp(sp(c, K.recta));
  const head = at(BLUE, L_BLUE, k); const mid = at(BLUE, L_BLUE, 0.5);
  return (
    <MathScene c={c} from={P.p7} to={P.p8} enter="zoom" exit="cut">
      <ZenMap c={c} html={<>
        <Badge c={c} x={S.x} y={S.y} kind="socorrista" ring={C.cyan} from={P.p7 + 0.1} expr={E([P.p7, "thinking"], [K.curta, "smug"])} />
        <Badge c={c} x={D.x} y={D.y} kind="dona" state="panic" ring={C.coral} from={P.p7 + 0.2} expr={E([P.p7, "scared"])} />
        <Chip c={c} at={K.curta} x={mid.x - 210} y={mid.y - 80} text="camí més curt ✓" color={C.cyan} />
      </>}>
        <Route d={BLUE} k={k} color={C.cyan} />
        {k > 0.02 && k < 0.99 ? <circle cx={head.x} cy={head.y} r={15} fill="#FFFFFF" filter={fx("z").bloom} /> : null}
      </ZenMap>
    </MathScene>
  );
};
const P8: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p8} to={P.p9} backdrop="beach" enter="cut" exit="cut"
    cam={[{at: P.p8, x: 320, y: 1250, z: 1.1}, {at: P.p9, x: 880, y: 1250, z: 1.2}]}>
    <Streak c={c} lag={1.8} layers={5} op={0.35}>
      {(cc) => <Character c={cc} kind="socorrista" framing="full" x={lerp(260, 860, prog(cc.t, P.p8, P.p9))} y={RUN_Y} state="walk" speaking expr={E([P.p8, "determined"], [9.3, "angry"])} />}
    </Streak>
  </StoryScene>
);
/** Aigua opaca per davant del personatge: tapa tot el cos de la cintura cap avall, amb ona i escuma. */
const WaistWater: React.FC<{t: number}> = ({t}) => {
  const y0 = WAIST_Y + Math.sin(t * 3) * 6;
  const top = Array.from({length: 38}, (_, j) => `${j ? "L" : "M"}${-200 + j * 40} ${y0 + Math.sin(j * 0.6 + t * 4) * 12}`).join(" ");
  return (
    <svg width={W + 400} height={H + 600} style={{position: "absolute", left: -200, top: 0, overflow: "visible"}}>
      <defs>
        <linearGradient id="waist-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3DB2EE" /><stop offset="0.35" stopColor="#1D8DD6" /><stop offset="1" stopColor="#062C5A" />
        </linearGradient>
      </defs>
      <path d={`${top} L ${W + 200} ${H + 600} L -200 ${H + 600} Z`} transform="translate(200 0)" fill="url(#waist-g)" />
      <path d={top} transform="translate(200 0)" fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={0.85} />
    </svg>
  );
};
const P9: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p9} to={P.p10} backdrop="sea" mood="cold" zoom={[1, 1.25]} enter="cut" exit="cut">
    <Water t={c.t} seed={5} cy={1200} />
    <Character c={c} kind="socorrista" framing="full" x={540} y={SWIM_Y} scale={1.15} state="swim" speaking expr={E([P.p9, "sad"], [10.55, "scared"])} />
    <WaistWater t={c.t} />
  </StoryScene>
);
// P10 · zenital: el token blau es frena a l'aigua
const P10: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  const pos = (t: number) => at(BLUE, L_BLUE, raceK((t - P.p10) / 4, FS_B, US_B));
  return (
    <MathScene c={c} from={P.p10} to={P.p11} enter="cut" exit="cut">
      <ZenMap c={c} html={<>
        <Badge c={c} x={S.x} y={S.y} kind="socorrista" state="swim" ring={C.cyan} from={P.p10} expr={E([P.p10, "scared"])} />
        <Streak c={c} lag={1.6} layers={6} op={0.5}>{() => <Tok pos={pos} color={C.cyan} />}</Streak>
        <div style={{position: "absolute", left: 0, top: 1480, width: W, textAlign: "center", opacity: clamp(sp(c, K.perdras))}}>
          <div style={{fontFamily: MONO, fontSize: 40, fontWeight: 700, color: C.gray}}>TEMPS PERDUT</div>
          <div style={{fontFamily: MONO, fontSize: 120, fontWeight: 800, color: C.coral, textShadow: `0 0 30px ${C.coral}88`}}>
            +<Odometer c={c} start={K.perdras} value={2.4} decimals={1} size={120} color={C.coral} /> s
          </div>
        </div>
      </>}>
        <Route d={BLUE} k={1} color={C.cyan} w={8} op={0.45} />
      </ZenMap>
    </MathScene>
  );
};

const P11: React.FC<{c: Cx}> = ({c}) => {
  const rise = prog(c.t, P.p11, P.p12, easeInCubic);
  const beat = Math.max(0, Math.sin((c.t - P.p11) * 12));
  return (
    <StoryScene c={c} from={P.p11} to={P.p12} backdrop="sea" mood="tense" zoom={[1.05, 1.3]} enter="cut" exit="whip">
      <Water t={c.t} seed={7} />
      <Character c={c} kind="dona" framing="face" state="drown" expr={E([P.p11, "sad"], [13.7, "scared"])} />
      <div style={{position: "absolute", left: -200, width: W + 400, bottom: -200, height: 200 + lerp(0, 800, rise), background: "linear-gradient(180deg, rgba(30,120,220,0.55), rgba(10,60,140,0.85))"}} />
      <Prop c={c} kind="clock" x={860} y={1500} scale={0.7} color="#FF3B5C" />
      <AbsoluteFill style={{boxShadow: `inset 0 0 220px rgba(255,59,92,${0.55 * beat})`}} />
    </StoryScene>
  );
};

// ═════════════════ BLOC 3 · EL GIRO SECRET ═════════════════
// P12 · zenital: ruta groga guanya el duel de cronòmetres
const P12: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const kA = clamp(sp(c, K.cami));
  const posA = (tt: number) => at(AMBER, L_AMB, raceK((tt - K.cami) / TA, FS_A, US_A));
  const posB = (tt: number) => at(BLUE, L_BLUE, raceK((tt - K.cami) / TB, FS_B, US_B));
  const eA = clamp(t - K.cami, 0, TA) * SIMK; const eB = clamp(t - K.cami, 0, TB) * SIMK;
  const z = lerp(1, 1.25, prog(t, K.vorera - 0.15, K.vorera + 0.6, easeInOutCubic));
  const ring = prog(t, K.vorera, K.vorera + 0.7, easeOutCubic);
  return (
    <MathScene c={c} from={P.p12} to={P.p13} enter="whip" exit="cut">
      <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: `${KNEE.x}px ${KNEE.y}px`}}>
        <ZenMap c={c} html={<>
          <Badge c={c} x={S.x} y={S.y} kind="socorrista" state="walk" ring={C.cyan} from={P.p12} expr={E([P.p12, "proud"])} />
          <Badge c={c} x={D.x} y={D.y} kind="dona" state="panic" ring={C.coral} from={P.p12 + 0.1} expr={E([P.p12, "scared"])} />
          <Streak c={c} lag={1.4} layers={5} op={0.45}>
            {() => <><Tok pos={posB} color={C.cyan} from={K.cami - 0.05} r={16} /><Tok pos={posA} color={C.amber} from={K.cami - 0.05} /></>}
          </Streak>
          <Chip c={c} at={K.pertant} x={290} y={1560} text={`BLAU ${fmt(eB, 1)} s`} color={C.cyan} size={40} />
          <Chip c={c} at={K.pertant} x={790} y={1560} text={`GROC ${fmt(eA, 1)} s`} color={C.amber} size={40} />
          <Chip c={c} at={K.doblega} x={790} y={1470} text="−2,4 s" color={C.amber} size={52} />
        </>}>
          <Route d={BLUE} k={1} color="#6B7280" w={8} op={0.5} />
          <Route d={AMBER} k={kA} color={C.amber} w={12} />
          {t >= K.vorera ? <>
            <circle cx={KNEE.x} cy={KNEE.y} r={lerp(20, 110, ring)} fill="none" stroke={C.amber} strokeWidth={6} opacity={1 - ring} />
            <circle cx={KNEE.x} cy={KNEE.y} r={16} fill={C.amber} filter={fx("z").bloom} />
          </> : null}
        </ZenMap>
      </AbsoluteFill>
    </MathScene>
  );
};
const P13: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p13} to={P.p14} backdrop="beach" mood="warm" zoom={[1, 1.12]} punch={[c.K.bogeria]} enter="cut" exit="cut">
    <Character c={c} kind="socorrista" framing="bust" x={420} state="speak" speaking expr={E([P.p13, "surprised"], [19.0, "mischief"])} />
    <Prop c={c} kind="bulb" x={830} y={760} scale={1.4} from={c.K.bogeria} />
  </StoryScene>
);

// ───────── Òptica (P14–P16): el raig entra a l'aigua, frena i es torça (n₂ = 1,33 [COMPROBAR]) ─────────
const OX = 540; const OY = 1000;
const SRC: Pt = {x: 920, y: 680};
const AIR = `M${SRC.x} ${SRC.y} L${OX} ${OY}`;
const W0 = `M${OX} ${OY} L${OX - 428.3} ${OY + 360.7}`; // sense refracció (el que "esperaries")
const W1 = `M${OX} ${OY} L${OX - 322.1} ${OY + 458.1}`; // refractat (sin θ₂ = sin θ₁ / 1,33)
const ARC1 = "M540 870 A130 130 0 0 1 639.4 916.3";
const ARC2 = "M540 1130 A130 130 0 0 1 465.2 1106.3";
const L1 = getLength(AIR); const V_AIR = L1 / 0.9; const N2 = 1.33;

const Optics: React.FC<{c: Cx; corner?: boolean}> = ({c, corner}) => {
  const {K, t} = c;
  const bend = prog(t, K.torca, K.torca + 0.5, easeInOutCubic);
  const wPath = interpolatePath(bend, W0, W1);
  const pulse = reactPulse(t, [K.torca + 0.3, K.casual], 0.7);
  const nPulse = reactPulse(t, [K.vertical], 0.7);
  const shrink = prog(t, K.llum, K.llum + 0.9, easeInOutCubic);
  const t0 = K.laser - 0.9; const per = 0.28;
  const parts: Pt[] = [];
  for (let i = Math.max(0, Math.floor((t - 2.3 - t0) / per)); i <= Math.floor((t - t0) / per); i++) {
    const age = t - (t0 + i * per);
    if (age < 0) continue;
    const s = age * V_AIR;
    if (s <= L1) parts.push(pt(AIR, s));
    else { const sw = (age - L1 / V_AIR) * V_AIR / N2; if (sw <= 560) parts.push(pt(wPath, sw)); }
  }
  const g = fx("o");
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
        <Glows idPrefix="o" />
        <rect x={0} y={OY} width={W} height={H - OY} fill="#0EA5E9" opacity={0.13} />
        <line x1={0} x2={W} y1={OY} y2={OY} stroke="#7DD3FC" strokeWidth={4} opacity={0.6} />
        <line x1={OX} x2={OX} y1={560} y2={1560} stroke={C.white} strokeWidth={4 + 6 * nPulse} strokeDasharray="10 16" opacity={0.45 + 0.5 * nPulse} filter={g.glow} />
        <path d={AIR} fill="none" stroke={C.white} strokeWidth={8} strokeLinecap="round" filter={g.glow} {...evolvePath(prog(t, t0, K.laser), AIR)} />
        <path d={wPath} fill="none" stroke={mixHex(C.coral, C.cyan, bend)} strokeWidth={8 + 10 * pulse} strokeLinecap="round" filter={g.glow} {...evolvePath(clamp(sp(c, K.laser)), wPath)} />
        {parts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={10} fill="#FFFFFF" opacity={0.9} filter={g.bloom} />)}
        {shrink >= 1 ? <circle cx={SRC.x} cy={SRC.y} r={14 + 4 * Math.sin(t * 8)} fill="#FFFFFF" filter={g.bloom} /> : null}
      </svg>
      <div style={{position: "absolute", left: 40, top: 930, fontFamily: MONO, fontSize: 36, fontWeight: 800, color: C.gray}}>AIRE</div>
      <div style={{position: "absolute", left: 40, top: 1030, fontFamily: MONO, fontSize: 36, fontWeight: 800, color: "#7DD3FC"}}>AIGUA</div>
      {shrink < 1 ? <Badge c={c} x={lerp(540, SRC.x, shrink)} y={lerp(850, SRC.y, shrink)} r={lerp(96, 16, shrink)} kind="socorrista" ring={C.cyan} from={P.p14} expr={E([P.p14, "thinking"], [K.llum, "surprised"])} /> : null}
      {corner ? <Badge c={c} x={110} y={1640} r={64} kind="socorrista" ring={C.cyan} from={K.llum + 1} expr={E([P.p14, "thinking"], [K.torca, "surprised"])} /> : null}
    </AbsoluteFill>
  );
};
const P14: React.FC<{c: Cx}> = ({c}) => (
  <MathScene c={c} from={P.p14} to={P.p15} enter="cut" exit="cut">
    <Optics c={c} corner />
    <Chip c={c} at={c.K.frena} x={800} y={1250} text="frena…" color={C.coral} />
  </MathScene>
);
const P15: React.FC<{c: Cx}> = ({c}) => (
  <MathScene c={c} from={P.p15} to={P.p16} punch={[c.K.casual]} enter="cut" exit="cut"><Optics c={c} /></MathScene>
);
const LA1 = getLength(ARC1); const LA2 = getLength(ARC2);
const P16: React.FC<{c: Cx}> = ({c}) => {
  const {K} = c;
  const f = clamp(sp(c, K.snell));
  const m1 = pt(ARC1, LA1 / 2); const m2 = pt(ARC2, LA2 / 2);
  const lab = (p: Pt, dx: number, dy: number, tex: string, col: string) => (
    <div style={{position: "absolute", left: p.x + dx, top: p.y + dy, transform: "translate(-50%,-50%)"}}><Tex tex={tex} size={50} color={col} /></div>
  );
  return (
    <MathScene c={c} from={P.p16} to={P.p17} enter="cut" exit="cut">
      <Optics c={c} />
      <svg width={W} height={H} style={{position: "absolute", inset: 0}}>
        <path d={ARC1} fill="none" stroke={C.cyan} strokeWidth={8} strokeLinecap="round" filter={fx("o").glow} {...evolvePath(clamp(sp(c, K.snell + 0.3)), ARC1)} />
        <path d={ARC2} fill="none" stroke={C.amber} strokeWidth={8} strokeLinecap="round" filter={fx("o").glow} {...evolvePath(clamp(sp(c, K.snell + 0.6)), ARC2)} />
      </svg>
      {c.t >= K.snell + 0.5 ? lab(m1, 36, -30, "\\theta_1", C.cyan) : null}
      {c.t >= K.snell + 0.8 ? lab(m2, -40, 30, "\\theta_2", C.amber) : null}
      <FormulaBox y={470} opacity={f} scale={0.9 + 0.1 * f} border={C.violet}>
        <Tex tex="n_1 \sin\theta_1 = n_2 \sin\theta_2" size={60} color={C.white} glow={C.violet} />
      </FormulaBox>
      <Chip c={c} at={K.snell + 0.3} x={170} y={880} text="n₁ ≈ 1" color={C.cyan} size={40} />
      <Chip c={c} at={K.trepitja} x={190} y={1150} text="n₂ = 1,33" color={C.amber} size={46} />
    </MathScene>
  );
};

// ═════════════════ BLOC 4 · CLÍMAX ═════════════════
const Cameu: React.FC<{c: Cx; from: number; to: number; zoom: readonly [number, number]; punch?: readonly number[]; board?: boolean}> = ({c, from, to, zoom, punch, board}) => (
  <StoryScene c={c} from={from} to={to} backdrop="classroom" zoom={zoom} punch={punch} enter="cut" exit="cut">
    {board ? <Prop c={c} kind="whiteboard" x={800} y={1050} scale={0.9} from={from + 0.05} /> : null}
    <Character c={c} kind="cientific" framing="bust" x={340} state="point" speaking expr={E([P.p17, "proud"], [35.0, "smug"])} />
  </StoryScene>
);
const P19: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const t0 = 38.8;
  const posA = (tt: number) => at(AMBER, L_AMB, raceK((tt - t0) / (K.rapid - t0), FS_A, US_A));
  const lit = prog(t, K.rapid - 0.2, K.rapid + 0.2);
  const xk = clamp(sp(c, K.curt));
  const mid = at(BLUE, L_BLUE, 0.5);
  const X1 = `M${mid.x - 34} ${mid.y - 34} L${mid.x + 34} ${mid.y + 34}`;
  const X2 = `M${mid.x + 34} ${mid.y - 34} L${mid.x - 34} ${mid.y + 34}`;
  return (
    <MathScene c={c} from={P.p19} to={P.p20} punch={[K.rapid]} enter="cut" exit="cut">
      <ZenMap c={c} html={<>
        <Badge c={c} x={D.x} y={D.y} kind="dona" ring={C.coral} from={P.p19} expr={E([P.p19, "scared"], [K.rapid, "happy"])} />
        <Streak c={c} lag={1.4} layers={5} op={0.45}>{() => <Tok pos={posA} color={C.amber} from={t0} />}</Streak>
        <Chip c={c} at={K.curt} x={mid.x - 200} y={mid.y - 90} text="camí més curt" color={C.gray} />
      </>}>
        <Route d={BLUE} k={1} color="#6B7280" w={8} op={lerp(0.6, 0.25, xk)} />
        <Route d={X1} k={xk} color={C.coral} w={12} />
        <Route d={X2} k={xk} color={C.coral} w={12} />
        <Route d={AMBER} k={1} color={C.amber} w={lerp(8, 18, lit)} op={lerp(0.45, 1, lit)} />
        <circle cx={S.x} cy={S.y} r={14} fill={C.cyan} />
      </ZenMap>
    </MathScene>
  );
};

// ═════════════════ BLOC 5 · CTA + BUCLE PERFECTE ═════════════════
const Burst: React.FC<{t: number; at: number; x: number; y: number}> = ({t, at: a, x, y}) => {
  const k = prog(t, a, a + 0.5, easeOutCubic); const o = win(t, a, a + 0.6, 0.05, 0.3);
  if (o <= 0) return null;
  return (
    <svg width={W} height={H} style={{position: "absolute", inset: 0, overflow: "visible"}}>
      {Array.from({length: 16}, (_, i) => {
        const an = (i / 16) * Math.PI * 2; const r0 = 300 + k * 80; const r1 = r0 + 100 + k * 160;
        return <line key={i} x1={x + Math.cos(an) * r0} y1={y + Math.sin(an) * r0} x2={x + Math.cos(an) * r1} y2={y + Math.sin(an) * r1} stroke="#FFE066" strokeWidth={10} strokeLinecap="round" opacity={o} />;
      })}
    </svg>
  );
};
const P20: React.FC<{c: Cx}> = ({c}) => (
  <StoryScene c={c} from={P.p20} to={P.p21} backdrop="beach" mood="warm" zoom={[1, 1.1]} punch={[c.K.volat]} enter="cut" exit="cut">
    <Character c={c} kind="socorrista" framing="bust" state="speak" speaking expr={E([P.p20, "shocked"], [41.3, "laugh"])} />
    <Burst t={c.t} at={c.K.volat} x={540} y={900} />
  </StoryScene>
);
const P21: React.FC<{c: Cx}> = ({c}) => {
  const {K, t} = c;
  const w = win(t, K.instintFi, K.instintFi + 0.9, 0.05, 0.4);
  return (
    <>
      <StoryScene c={c} from={P.p21} to={P.end} backdrop="beach" mood="warm" zoom={[1, 1.08]} enter="cut" exit="cut" />
      <CabraCTA c={c} start={41.5} end={P.end} likeTime={K.like} followTime={K.segueix} />
      {w > 0 ? [[780, 600, 90], [860, 700, 60], [720, 540, 50]].map(([x, y, s], i) => (
        <div key={i} style={{position: "absolute", left: x, top: y - 40 * (1 - w), transform: `translate(-50%,-50%) scale(${w})`, fontSize: s, color: C.amber, opacity: w, textShadow: `0 0 20px ${C.amber}`}}>✦</div>
      )) : null}
    </>
  );
};

export const ReelSocorristaV3: React.FC<MathReelProps> = ({timestamps, voiceFile, showSubtitles = true, sfxGain = 0.6}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K), [K]);
  const {t} = c; const q = K.quan;
  const through = prog(t, q, q + 0.4, easeInCubic);
  const lp = prog(t, q + 0.2, q + 0.7, easeOutCubic);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} showSubtitles={false} sfxGain={sfxGain} duck>
      <P1 c={c} /><P2 c={c} /><P3 c={c} /><P4 c={c} /><P5 c={c} /><P6 c={c} /><P7 c={c} /><P8 c={c} /><P9 c={c} /><P10 c={c} />
      <P11 c={c} /><P12 c={c} /><P13 c={c} /><P14 c={c} /><P15 c={c} /><P16 c={c} />
      <Cameu c={c} from={P.p17} to={P.p18} zoom={[1, 1.1]} board />
      <Cameu c={c} from={P.p18} to={P.p19} zoom={[1.15, 1.35]} punch={[K.fermat]} />
      <P19 c={c} />
      <BigStatement c={c} at={K.fermat} until={K.fermat + 1.5} lines={["PRINCIPI DE FERMAT", "MÍNIM TEMPS"]} accent={C.amber} size={84} />
      <P20 c={c} />
      <AbsoluteFill style={{transform: `scale(${1 + 5 * through})`, transformOrigin: "540px 820px", opacity: 1 - prog(t, q + 0.15, q + 0.4)}}>
        <P21 c={c} />
      </AbsoluteFill>
      {/* Bucle perfecte: zoom-through + flash cap al fotograma 0 (P1 congelat a t=0) */}
      <Flash c={c} at={q + 0.15} dur={0.4} />
      {t >= q + 0.2 ? (
        <AbsoluteFill style={{opacity: prog(t, q + 0.2, q + 0.4), transform: lp < 1 ? `scale(${lerp(0.45, 1, lp)})` : undefined}}>
          <P1 c={{...c, t: 0, frame: 0}} />
        </AbsoluteFill>
      ) : null}
      {showSubtitles && c.frame > 0 ? <Captions c={c} cues={cues} /> : null}
    </ReelStageV2>
  );
};
