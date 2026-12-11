/**
 * ReelLayout — capa de compatibilitat sobre `src/lib/reelKit.tsx`.
 * Re-exporta TOT el kit (C, buildCues, prepareWords, Subtitles, Hud, ...) i manté l'API antiga:
 * <ReelLayout>, findWordTime, SfxTrigger, COLORS, SAFE, SUBTITLE_BAR_HEIGHT.
 * Vídeos nous: importar directament de `../lib/reelKit` i usar `useReel` + `ReelStage`.
 */
import React, {useMemo} from "react";
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import {
  BackgroundGrid, C, Hud, SfxTrack, Subtitles, Vignette, buildCues, prepareWords,
  type Ctx, type HudMode, type Sfx,
} from "../lib/reelKit";

export * from "../lib/reelKit";

export type WordTimestamp = {word: string; start: number; end: number};
export type TimestampsData = {duration: number; full_text: string; words: WordTimestamp[]};
export type SfxName = "pop" | "whoosh" | "click" | "impact" | "alert";
export type SfxTrigger = {sfx: SfxName; timeSec: number};
export type ResolvedSfx = {file: SfxName; keyword: string; time: number; exact: boolean};

/** Encontra el segon d'inici d'una paraula exacta (n-èsima aparició). 0 si no existeix. */
export const findWordTime = (words: WordTimestamp[], targetWord: string, occurrenceIndex = 0): number => {
  const matches = words.filter((w) => w.word.toLowerCase() === targetWord.toLowerCase());
  return matches.length > occurrenceIndex ? matches[occurrenceIndex].start : 0;
};

/** Tokens antics (compatibilitat). */
export const COLORS = {
  bg: "#07090E",
  cyan: "#00F5D4",
  violet: "#8B5CF6",
  amber: "#F59E0B",
  muted: "#A3A8AD",
  subtitleBar: "rgba(0, 0, 0, 0.6)",
} as const;

export const SAFE = {left: 81, right: 81, top: 144, bottom: 144, width: 918, height: 1632} as const;
export const SUBTITLE_BAR_HEIGHT = 288;

const DEFAULT_MODE = (): HudMode => ({label: "REEL", color: C.cyan});

/**
 * Contenidor clàssic: fons, zona segura 918x1632 (children, origen 81,144), HUD, subtítols karaoke
 * (kit, multilínia a 1280-1480) i SFX (`public/audio/sfx/`).
 */
export const ReelLayout: React.FC<{
  timestamps: TimestampsData;
  audioSrc?: string;
  sfxTriggers?: SfxTrigger[];
  isLooping?: boolean;
  modeAt?: (c: Ctx) => HudMode;
  children: React.ReactNode;
}> = ({timestamps, audioSrc, sfxTriggers = [], modeAt = DEFAULT_MODE, children}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const words = useMemo(() => prepareWords(timestamps), [timestamps]);
  const cues = useMemo(() => buildCues(words), [words]);
  const sfx = useMemo<Sfx[]>(() => sfxTriggers.map((s) => ({file: s.sfx, at: s.timeSec})), [sfxTriggers]);
  const c: Ctx = {t: frame / fps, fps, frame, K: {}, tEnd: Math.max(0.01, (durationInFrames - 1) / fps)};

  return (
    <AbsoluteFill style={{background: C.bg, overflow: "hidden"}}>
      <BackgroundGrid vignette={false} />
      <div style={{position: "absolute", left: SAFE.left, top: SAFE.top, width: SAFE.width, height: SAFE.height}}>{children}</div>
      <Vignette />
      <Hud c={c} modeAt={modeAt} />
      <Subtitles c={c} cues={cues} />
      {audioSrc ? <Audio src={staticFile(audioSrc)} /> : null}
      <SfxTrack sfxList={sfx} fps={fps} total={durationInFrames} dir="audio/sfx" />
    </AbsoluteFill>
  );
};
