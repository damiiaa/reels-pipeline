/**
 * Kit-Galeria — composició d'inspecció per al Remotion Studio (no es renderitza per entregar).
 * Recorre visuals del kit v2: escenaris, arquetips amb expressions, la cabra (gestos + CTA) i
 * els subtítols v2 sobre fons clar i fosc. Tot determinista en el frame (sense Math.random).
 */
import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import type {Cue} from "./lib/reelKit";
import {
  BACKDROP_KINDS, BODY_STATES, CABRA_GESTURES, CHARACTER_KINDS, EXPRESSIONS,
} from "./lib/v2/catalog";
import {Character, type ClockW} from "./lib/v2/characters";
import {Cabra, CabraCTA} from "./lib/v2/cabra";
import {BigStatement, Captions, StoryScene} from "./lib/v2/stage";
import {NEON, STORY_FONT, W2} from "./lib/v2/style";

// Durada de cada bloc (segons) i fps.
const SCENE = 6;
const FPS = 60;

// ───────────── rellotge v2 (ClockW) ─────────────
const makeClock = (frame: number, fps: number): ClockW => ({t: frame / fps, fps});

// cues de prova per als subtítols (desplaçades a la secció 4: [SCENE*4, SCENE*5]) with word.key.
const CAPTION_START = SCENE * 4;
const demoCues = (): Cue[] => [
  {
    start: CAPTION_START + 0.5,
    end: CAPTION_START + 3.0,
    words: [
      {text: "Així", norm: "així", start: CAPTION_START + 0.5, end: CAPTION_START + 0.95, key: false},
      {text: "es", norm: "es", start: CAPTION_START + 0.95, end: CAPTION_START + 1.2, key: false},
      {text: "veu", norm: "veu", start: CAPTION_START + 1.2, end: CAPTION_START + 1.6, key: false},
      {text: "matemàtiques", norm: "matemàtiques", start: CAPTION_START + 1.6, end: CAPTION_START + 3.0, key: true},
    ],
  },
  {
    start: CAPTION_START + 3.3,
    end: CAPTION_START + 5.6,
    words: [
      {text: "La", norm: "la", start: CAPTION_START + 3.3, end: CAPTION_START + 3.6, key: false},
      {text: "cabra", norm: "cabra", start: CAPTION_START + 3.6, end: CAPTION_START + 4.2, key: true},
      {text: "ho", norm: "ho", start: CAPTION_START + 4.2, end: CAPTION_START + 4.5, key: false},
      {text: "explica", norm: "explica", start: CAPTION_START + 4.5, end: CAPTION_START + 5.6, key: false},
    ],
  },
];

// ───────────── FONS GLOBAL (label de la galeria) ─────────────
const GitLabel: React.FC<{label: string}> = ({label}) => (
  <div
    style={{
      position: "absolute",
      top: 84,
      left: 60,
      padding: "14px 26px",
      borderRadius: 40,
      background: "rgba(0,0,0,0.6)",
      border: `2px solid ${NEON.cyan}`,
      color: "#E9FFFB",
      fontFamily: STORY_FONT,
      fontWeight: 800,
      fontSize: 30,
      letterSpacing: 1,
      zIndex: 50,
    }}
  >
    {label}
  </div>
);

// ───────────── SECCIONS (progressió automàtica dins del bloc) ─────────────
const Section: React.FC<{at: number; end: number; label: string; children: React.ReactNode}> = ({at, end, label, children}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (t < at || t >= end) return null;
  return (
    <AbsoluteFill style={{background: "#0B0F1A"}}>
      {children}
      <GitLabel label={label} />
    </AbsoluteFill>
  );
};

// ───────────── 1. ESCENARIS ─────────────
const BackdropsShow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const total = BACKDROP_KINDS.length;
  const per = SCENE / total;
  return (
    <>
      {BACKDROP_KINDS.map((kind, i) => {
        const at = i * per;
        const end = at + per;
        if (t < at || t >= end) return null;
        return (
          <StoryScene key={kind} c={{t, fps: FPS}} from={at} to={end} backdrop={kind} enter="fade" exit="fade" zoom={[1, 1.05]}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 240,
                width: W2,
                textAlign: "center",
                color: "#FFF",
                fontFamily: STORY_FONT,
                fontWeight: 900,
                fontSize: 56,
                textShadow: "0 4px 20px rgba(0,0,0,0.8)",
              }}
            >
              {kind}
            </div>
          </StoryScene>
        );
      })}
    </>
  );
};

// ───────────── 2. ARQUETIPS + EXPRESSIONS ─────────────
const CharactersShow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const total = CHARACTER_KINDS.length;
  const per = SCENE / total;
  const c = makeClock(frame, FPS);
  return (
    <>
      {CHARACTER_KINDS.map((kind, i) => {
        const at = i * per;
        const end = at + per;
        if (t < at || t >= end) return null;
        // expressió que canvia automàticament; estat viu
        const exprIdx = Math.floor((t - at) / 1.2) % EXPRESSIONS.length;
        const stateIdx = Math.floor((t - at) / 1.6) % BODY_STATES.length;
        return (
          <AbsoluteFill key={kind} style={{background: "linear-gradient(180deg,#1B2338,#0B0F1A)"}}>
            <Character
              c={c}
              kind={kind}
              framing="full"
              x={W2 / 2}
              y={1280}
              scale={1.05}
              expression={EXPRESSIONS[exprIdx]}
              state={BODY_STATES[stateIdx]}
              from={at}
              enter="rise"
              seed={i}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 260,
                width: W2,
                textAlign: "center",
                color: "#FFF",
                fontFamily: STORY_FONT,
                fontWeight: 900,
                fontSize: 52,
                textShadow: "0 4px 20px rgba(0,0,0,0.8)",
              }}
            >
              {kind} · {EXPRESSIONS[exprIdx]} · {BODY_STATES[stateIdx]}
            </div>
          </AbsoluteFill>
        );
      })}
    </>
  );
};

// ───────────── 3. CABRA + GESTOS + CTA ─────────────
const CabraShow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const c = makeClock(frame, FPS);
  const gestures = CABRA_GESTURES;
  const per = SCENE / gestures.length;
  return (
    <AbsoluteFill style={{background: "linear-gradient(180deg,#2A1A0F,#120C08)"}}>
      {gestures.map((g, i) => {
        const at = i * per;
        const end = at + per;
        if (t < at || t >= end) return null;
        return (
          <Cabra
            key={g}
            c={c}
            framing="bust"
            x={W2 / 2}
            y={960}
            scale={1.6}
            gesture={g}
            expression="happy"
            style="cartoon"
            from={at}
            enter="pop"
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 250,
          width: W2,
          textAlign: "center",
          color: "#F3E8D4",
          fontFamily: STORY_FONT,
          fontWeight: 900,
          fontSize: 58,
          textShadow: "0 4px 20px rgba(0,0,0,0.8)",
        }}
      >
        LA CABRA
      </div>
    </AbsoluteFill>
  );
};

// ───────────── CTA complet (cabra que entra + cor + SEGUEIX-ME) ─────────────
const CabraCTAShow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const c = makeClock(frame, FPS);
  if (t < 0.2) return null;
  return (
    <AbsoluteFill style={{background: "linear-gradient(180deg,#241509,#0F0A05)"}}>
      <CabraCTA c={c} start={0.2} end={SCENE} likeTime={1.6} followTime={2.4} label="SEGUEIX-ME" />
      <GitLabel label="CabraCTA → hook final" />
    </AbsoluteFill>
  );
};

// ───────────── 4. SUBTÍTOLS V2 (fons fosc i clar) ─────────────
const CaptionsShow: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const c = makeClock(frame, FPS);
  const dark = Math.floor((t - CAPTION_START) / (SCENE / 2)) % 2 === 0;
  return (
    <AbsoluteFill style={{background: dark ? "#141A29" : "#F3EEE3"}}>
      <Captions c={c} cues={demoCues()} position="top" accent={dark ? NEON.amber : "#2A1A12"} scrim={!dark} />
      <BigStatement c={c} at={CAPTION_START + 1.2} until={SCENE * 5} lines={["CADA PREGUNTA", "ES RESPON AMB MATES"]} accent={NEON.cyan} />
    </AbsoluteFill>
  );
};

// ───────────── COMPOSICIÓ (5 blocs × SCENE s = 30 s; per inspecció a Studio) ─────────────
// Cada secció ja es mostra/amaga segons el seu rang temporal; aquí només les apilem en ordre.
export const KitGaleria: React.FC = () => (
  <AbsoluteFill style={{background: "#0B0F1A"}}>
    <Section at={0} end={SCENE} label="1 · ESCENARIS"><BackdropsShow /></Section>
    <Section at={SCENE} end={SCENE * 2} label="2 · ARQUETIPS + EXPRESSIONS"><CharactersShow /></Section>
    <Section at={SCENE * 2} end={SCENE * 3} label="3 · LA CABRA (gestos)"><CabraShow /></Section>
    <Section at={SCENE * 3} end={SCENE * 4} label="CabraCTA (hook)"><CabraCTAShow /></Section>
    <Section at={SCENE * 4} end={SCENE * 5} label="4 · SUBTÍTOLS V2 (clar/fosc)"><CaptionsShow /></Section>
  </AbsoluteFill>
);