/**
 * Escenari v2: subtítols superiors sense barra, SFX suaus amb ducking sota la veu, escenes "story"
 * a pantalla completa (escenari + càmera + punch zooms) i escenes "math" (negre tècnic + grid neó).
 */
import React from "react";
import {AbsoluteFill, Audio, Sequence, staticFile} from "remotion";
import type {Ctx, Cue, KeyMap, Sfx} from "../reelKit";
import type {BackdropKind} from "./catalog";
import {Backdrop, type Mood} from "./backdrops";
import {voiceActivity, type TalkWord} from "./talk";
import {H2, LAYOUT_V2, MONO2, NEON, STORY_FONT, W2, clamp2, easeInOut2, lerp2, prog2, reactPulse, sp2, win2, type Clk} from "./style";

// ───────────────────────────── SFX ─────────────────────────────
/** Guany mestre dels SFX v2 (≈ −10 dB respecte la v1 combinat amb el banc `sfx/soft`). */
export const SFX_MASTER = 0.4;
/** Atenuació extra mentre sona la veu (0,5 ≈ −6 dB). */
export const SFX_DUCK = 0.5;

/** Pista de SFX v2: volum = vol × SFX_MASTER × gain × ducking (si hi ha `words`). Banc per defecte `public/sfx/soft/`. */
export const SfxTrackV2: React.FC<{sfxList: Sfx[]; fps: number; total: number; gain?: number; words?: readonly TalkWord[]; dir?: string}> = ({
  sfxList, fps, total, gain = 1, words, dir = "sfx/soft",
}) => (
  <>
    {sfxList.map((s, i) => {
      const from = Math.max(0, Math.round(s.at * fps));
      if (from >= total) return null;
      const base = (s.vol ?? 0.8) * SFX_MASTER * gain;
      return (
        <Sequence key={i} from={from} durationInFrames={Math.max(1, total - from)} layout="none">
          <Audio
            src={staticFile(`${dir}/${s.file}.wav`)}
            playbackRate={s.rate ?? 1}
            volume={(f) => {
              const tt = (from + f) / fps;
              const duck = words ? 1 - (1 - SFX_DUCK) * voiceActivity(words, tt) : 1;
              return clamp2(base * duck, 0, 1);
            }}
          />
        </Sequence>
      );
    })}
  </>
);

// ───────────────────────────── SUBTÍTOLS ─────────────────────────────
/**
 * Subtítols v2 sense barra (estil referència): text gran en negreta amb ombra; paraula activa blanca i
 * més gran, dites blanques, futures grises translúcides, claus en color `accent`. Màx. 2 línies.
 * `position`: "top" (250-440, per defecte) o "bottom" (1270-1480).
 */
export const Captions: React.FC<{c: Clk; cues: Cue[]; position?: "top" | "bottom"; accent?: string; size?: number; scrim?: boolean}> = ({
  c, cues, position = "top", accent = NEON.amber, size = 74, scrim = true,
}) => {
  const {t} = c;
  const cue = cues.find((q) => t >= q.start && t < q.end);
  const top = position === "top" ? LAYOUT_V2.captionTop : LAYOUT_V2.statementTop;
  const h = position === "top" ? LAYOUT_V2.captionHeight : LAYOUT_V2.statementHeight;
  return (
    <>
      {scrim ? (
        <div style={{position: "absolute", left: 0, width: W2, ...(position === "top" ? {top: 0, height: 560, background: "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.18) 60%, rgba(0,0,0,0) 100%)"} : {top: H2 - 860, height: 860, background: "linear-gradient(0deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 100%)"}), pointerEvents: "none"}} />
      ) : null}
      {cue ? (() => {
        const pop = clamp2(sp2(c, cue.start, {damping: 16, stiffness: 220}));
        return (
          <div style={{position: "absolute", left: 0, top, width: W2, height: h, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none"}}>
            <div style={{width: 960, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", gap: "0px 20px", transform: `translateY(${(1 - pop) * 14}px) scale(${0.95 + 0.05 * pop})`, opacity: 0.4 + 0.6 * pop}}>
              {cue.words.map((w, i) => {
                const active = t >= w.start && t < w.end;
                const past = t >= w.end;
                const k = active ? clamp2(sp2(c, w.start, {damping: 12, stiffness: 260})) : 0;
                const color = w.key ? accent : "#FFFFFF";
                const op = active ? 1 : past ? 0.92 : 0.45;
                return (
                  <span key={i} style={{
                    display: "inline-block", fontFamily: STORY_FONT, fontWeight: active || w.key ? 800 : 700, fontSize: size, lineHeight: 1.12,
                    color, opacity: op, transform: `scale(${1 + 0.08 * k})`, letterSpacing: -0.5,
                    textShadow: active
                      ? `0 4px 18px rgba(0,0,0,0.75), 0 0 26px ${w.key ? `${accent}99` : "rgba(255,255,255,0.35)"}`
                      : "0 4px 16px rgba(0,0,0,0.7), 0 2px 3px rgba(0,0,0,0.8)",
                  }}>{w.text}</span>
                );
              })}
            </div>
          </div>
        );
      })() : null}
    </>
  );
};

/** Frase gran inferior (estil "CADA PREGUNTA / SE BEBE AGUA"): 1a línia blanca, 2a en `accent` amb glow. */
export const BigStatement: React.FC<{c: Clk; at: number; until?: number; lines: readonly string[]; accent?: string; size?: number; y?: number}> = ({
  c, at, until = Infinity, lines, accent = NEON.cyan, size = 108, y = LAYOUT_V2.statementTop + LAYOUT_V2.statementHeight / 2,
}) => {
  const o = win2(c.t, at, until, 0.1, 0.25);
  if (o <= 0) return null;
  return (
    <div style={{position: "absolute", left: 0, width: W2, top: y, transform: "translateY(-50%)", display: "flex", flexDirection: "column", alignItems: "center", opacity: o, pointerEvents: "none"}}>
      {lines.map((ln, i) => {
        const s = clamp2(sp2(c, at + i * 0.14, {damping: 11, stiffness: 200}));
        const col = i === 0 ? "#F2F2F2" : accent;
        return (
          <div key={i} style={{fontFamily: STORY_FONT, fontWeight: 900, fontSize: size, lineHeight: 1.0, color: col, textTransform: "uppercase", letterSpacing: -1,
            transform: `scale(${0.6 + 0.4 * s})`, opacity: s, textShadow: `0 6px 24px rgba(0,0,0,0.7)${i > 0 ? `, 0 0 34px ${accent}88` : ""}`}}>{ln}</div>
        );
      })}
    </div>
  );
};

/** Bafarada de diàleg amb màquina d'escriure. `tail` indica cap on apunta. */
export const SpeechBubble: React.FC<{c: Clk; at: number; until?: number; x: number; y: number; text: string; tail?: "left" | "right" | "down"; w?: number; size?: number; perChar?: number; bg?: string; color?: string}> = ({
  c, at, until = Infinity, x, y, text, tail = "down", w = 560, size = 46, perChar = 0.03, bg = "#FFFFFF", color = "#1C130E",
}) => {
  const o = win2(c.t, at, until, 0.1, 0.2);
  if (o <= 0) return null;
  const s = clamp2(sp2(c, at, {damping: 12, stiffness: 200}));
  const shown = text.slice(0, Math.max(0, Math.round((c.t - at) / perChar)));
  const tailStyle: React.CSSProperties =
    tail === "down" ? {left: "50%", bottom: -34, transform: "translateX(-50%)", borderLeft: "26px solid transparent", borderRight: "26px solid transparent", borderTop: `38px solid ${bg}`} :
    tail === "left" ? {left: -34, top: "55%", borderTop: "22px solid transparent", borderBottom: "22px solid transparent", borderRight: `38px solid ${bg}`} :
    {right: -34, top: "55%", borderTop: "22px solid transparent", borderBottom: "22px solid transparent", borderLeft: `38px solid ${bg}`};
  return (
    <div style={{position: "absolute", left: x, top: y, width: w, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * s})`, opacity: o}}>
      <div style={{position: "relative", background: bg, borderRadius: 40, padding: "28px 36px", border: "6px solid #2A1A12", boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
        fontFamily: STORY_FONT, fontWeight: 700, fontSize: size, color, lineHeight: 1.2, minHeight: size * 1.2}}>
        {shown}
        <div style={{position: "absolute", width: 0, height: 0, ...tailStyle}} />
      </div>
    </div>
  );
};

// ───────────────────────────── ESCENES ─────────────────────────────
export type SceneTransition = "fade" | "whip" | "zoom" | "cut";

const transitionStyle = (t: number, from: number, to: number, enter: SceneTransition, exit: SceneTransition, dur = 0.3): React.CSSProperties | null => {
  if (t < from || t >= to) return null;
  const kin = enter === "cut" ? 1 : prog2(t, from, from + dur, easeInOut2);
  const kout = exit === "cut" ? 0 : prog2(t, to - dur, to, easeInOut2);
  let opacity = 1;
  let transform = "";
  let filter = "";
  if (enter === "fade") opacity *= kin;
  if (exit === "fade") opacity *= 1 - kout;
  if (enter === "whip" && kin < 1) { transform += ` translateX(${(1 - kin) * W2}px)`; filter = `blur(${(1 - kin) * 24}px)`; }
  if (exit === "whip" && kout > 0) { transform += ` translateX(${-kout * W2}px)`; filter = `blur(${kout * 24}px)`; }
  if (enter === "zoom" && kin < 1) { transform += ` scale(${lerp2(1.5, 1, kin)})`; opacity *= kin; }
  if (exit === "zoom" && kout > 0) { transform += ` scale(${lerp2(1, 0.7, kout)})`; opacity *= 1 - kout; }
  return {opacity, transform: transform || undefined, filter: filter || undefined};
};

/** Suma de "punch zooms" (0→1→0) a cada instant de la llista. */
export const punchAt = (t: number, times: readonly number[] | undefined, dur = 0.4): number => reactPulse(t, times, dur);

export type CamKeyV2 = {at: number; x?: number; y?: number; z?: number};

/**
 * Escena HISTÒRIA a pantalla completa: escenari + personatges grans. Càmera amb push-in lent
 * (`zoom: [z0, z1]`), keyframes opcionals (`cam`), "punch zooms" a les paraules clau (`punch`) i
 * paral·latge automàtic del fons. Fills en coordenades del llenç (1080×1920).
 */
export const StoryScene: React.FC<{
  c: Clk; from: number; to: number; backdrop?: BackdropKind; mood?: Mood; focus?: number; tint?: string; dim?: number;
  zoom?: readonly [number, number]; cam?: readonly CamKeyV2[]; punch?: readonly number[];
  enter?: SceneTransition; exit?: SceneTransition; children?: React.ReactNode; background?: React.ReactNode;
}> = ({c, from, to, backdrop, mood = "day", focus = 0, tint, dim = 0, zoom = [1, 1.07], cam, punch, enter = "fade", exit = "fade", children, background}) => {
  const ts = transitionStyle(c.t, from, to, enter, exit);
  if (!ts) return null;
  const t = c.t;
  let fx = W2 / 2;
  let fy = H2 / 2;
  let z = lerp2(zoom[0], zoom[1], prog2(t, from, to, easeInOut2));
  if (cam && cam.length) {
    let a = cam[0];
    let b = cam[cam.length - 1];
    for (let i = 0; i < cam.length - 1; i++) if (t >= cam[i].at && t <= cam[i + 1].at) { a = cam[i]; b = cam[i + 1]; }
    const k = t <= cam[0].at ? 0 : t >= cam[cam.length - 1].at ? 1 : prog2(t, a.at, b.at, easeInOut2);
    const A = t <= cam[0].at ? cam[0] : a;
    const B = t >= cam[cam.length - 1].at ? cam[cam.length - 1] : b;
    fx = lerp2(A.x ?? W2 / 2, B.x ?? W2 / 2, k);
    fy = lerp2(A.y ?? H2 / 2, B.y ?? H2 / 2, k);
    z = Math.exp(lerp2(Math.log(A.z ?? 1), Math.log(B.z ?? 1), k));
  }
  const p = punchAt(t, punch);
  z *= 1 + 0.08 * p;
  const rot = p * Math.sin(t * 40) * 0.8;
  const par = {x: Math.sin(t * 0.3) * 14 - (fx - W2 / 2) * 0.25, y: Math.cos(t * 0.23) * 9 - (fy - H2 / 2) * 0.25};
  const zb = Math.sqrt(z);
  return (
    <AbsoluteFill style={{...ts, overflow: "hidden"}}>
      <AbsoluteFill style={{transform: `scale(${zb})`, transformOrigin: "540px 960px"}}>
        {backdrop ? <Backdrop t={t} kind={backdrop} par={par} focus={focus} mood={mood} tint={tint} dim={dim} /> : null}
        {background}
      </AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${z}) translate(${W2 / 2 - fx}px, ${H2 / 2 - fy}px) rotate(${rot}deg)`, transformOrigin: "540px 960px"}}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Escena MATEMÀTICA: negre tècnic + grid neó + vinyeta (estètica 3B1B). Fills = simulació. */
export const MathScene: React.FC<{c: Clk; from: number; to: number; grid?: boolean; enter?: SceneTransition; exit?: SceneTransition; children?: React.ReactNode; punch?: readonly number[]}> = ({
  c, from, to, grid = true, enter = "fade", exit = "fade", children, punch,
}) => {
  const ts = transitionStyle(c.t, from, to, enter, exit);
  if (!ts) return null;
  const p = punchAt(c.t, punch);
  return (
    <AbsoluteFill style={{...ts, background: NEON.bg, overflow: "hidden"}}>
      {grid ? (
        <AbsoluteFill style={{
          backgroundImage: `linear-gradient(${NEON.grid} 2px, transparent 2px), linear-gradient(90deg, ${NEON.grid} 2px, transparent 2px), linear-gradient(rgba(20,26,41,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(20,26,41,0.5) 1px, transparent 1px)`,
          backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
        }} />
      ) : null}
      <AbsoluteFill style={{transform: `scale(${1 + 0.05 * p})`, transformOrigin: "540px 860px"}}>{children}</AbsoluteFill>
      <AbsoluteFill style={{background: "radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none"}} />
    </AbsoluteFill>
  );
};

/** Flash blanc breu (impacte). */
export const Flash: React.FC<{c: Clk; at: number; dur?: number; color?: string; max?: number}> = ({c, at, dur = 0.25, color = "#FFFFFF", max = 0.7}) => {
  const k = c.t >= at && c.t < at + dur ? 1 - (c.t - at) / dur : 0;
  if (k <= 0) return null;
  return <AbsoluteFill style={{background: color, opacity: k * max, pointerEvents: "none"}} />;
};

const SafeOverlayV2: React.FC = () => {
  const zone = (style: React.CSSProperties, label: string, color = "#FF2A85") => (
    <div style={{position: "absolute", border: `2px dashed ${color}`, background: `${color}14`, ...style}}>
      <span style={{position: "absolute", top: 4, left: 10, fontFamily: MONO2, fontSize: 22, color}}>{label}</span>
    </div>
  );
  return (
    <AbsoluteFill style={{pointerEvents: "none", zIndex: 9999}}>
      {zone({top: 0, left: 0, right: 0, height: 220}, "TOP 220")}
      {zone({bottom: 0, left: 0, right: 0, height: 420}, "BOTTOM 420")}
      {zone({top: 0, bottom: 0, left: 0, width: 60}, "")}
      {zone({top: 0, bottom: 0, right: 0, width: 60}, "")}
      {zone({top: LAYOUT_V2.captionTop, left: 0, right: 0, height: LAYOUT_V2.captionHeight}, "CAPTIONS v2", NEON.cyan)}
      {zone({top: LAYOUT_V2.statementTop, left: 0, right: 0, height: LAYOUT_V2.statementHeight}, "STATEMENT", NEON.amber)}
    </AbsoluteFill>
  );
};

/**
 * Estadi v2 per a vídeos NOUS. Sense HUD ni grid global (el grid el posa `MathScene`).
 * Ordre: fons → blocs (StoryScene/MathScene/…) → subtítols (dalt per defecte) → veu → SFX suaus amb ducking.
 */
export const ReelStageV2 = <K extends KeyMap>({
  c, cues, sfx, total, voiceFile, showSubtitles = true, captionPosition = "top", accent, safeOverlay = false,
  sfxGain = 1, duck = true, sfxDir = "sfx/soft", bg = "#0B0F1A", children,
}: {
  c: Ctx<K>; cues: Cue[]; sfx: Sfx[]; total: number; voiceFile?: string | null; showSubtitles?: boolean;
  captionPosition?: "top" | "bottom"; accent?: string; safeOverlay?: boolean; sfxGain?: number; duck?: boolean; sfxDir?: string; bg?: string;
  children: React.ReactNode;
}): React.ReactElement => (
  <AbsoluteFill style={{background: bg, overflow: "hidden"}}>
    {children}
    {showSubtitles ? <Captions c={c} cues={cues} position={captionPosition} accent={accent} /> : null}
    {safeOverlay ? <SafeOverlayV2 /> : null}
    {voiceFile ? <Audio src={staticFile(voiceFile)} /> : null}
    <SfxTrackV2 sfxList={sfx} fps={c.fps} total={total} gain={sfxGain} words={duck ? c.words : undefined} dir={sfxDir} />
  </AbsoluteFill>
);
