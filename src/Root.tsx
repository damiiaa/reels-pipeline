import React from "react";
import {Composition, staticFile, type CalculateMetadataFunction} from "remotion";
import {MathReel} from "./MathReel";
import {MathReelV2} from "./MathReelV2";
import {ReelLimit10} from "./ReelLimit10";
import {ReelInterferencia} from "./ReelInterferencia";
import {ReelSocorrista} from "./Reel-Socorrista";
import {ReelSocorristaV2} from "./Reel-Socorrista-V2";
import {ReelSocorristaV3} from "./Reel-Socorrista-V3";
import {ReelForquetaMicroones} from "./Reel-ForquetaMicroones";
import {ReelMicroones12cm} from "./Reel-Microones12cm";
import {ReelGTA6AiguaPart1} from "./Reel-GTA6AiguaPart1";
import {ReelGTA6MirallsPart2} from "./Reel-GTA6MirallsPart2";
import {ReelGTA6CabellPart3} from "./Reel-GTA6CabellPart3";
import {KitGaleria} from "./KitGaleria";
import type {MathReelProps, Timestamps} from "./lib/types";
import {VIDEO} from "./lib/tokens";

const VOICE_CANDIDATES = ["audio/Veu.mp3", "audio/veu.mp3", "audio/veu.wav", "audio/veu.m4a"];

/** Marge (s) després de l'última paraula: el vídeo talla just a "que..." per tancar el bucle. */
const LOOP_TAIL_S = 0.02;

const validateTimestamps = (data: unknown): Timestamps => {
  const d = data as Partial<Timestamps>;
  if (!d || typeof d.duration !== "number" || !Array.isArray(d.words)) {
    throw new Error("public/audio/timestamps.json no té l'estructura {duration, full_text, words[]}");
  }
  const words = d.words.filter(
    (w) => typeof w.word === "string" && typeof w.start === "number" && typeof w.end === "number",
  );
  return {duration: d.duration, full_text: d.full_text ?? words.map((w) => w.word).join(" "), audio: d.audio, words};
};

const exists = async (file: string, signal: AbortSignal): Promise<boolean> => {
  try {
    const res = await fetch(staticFile(file), {method: "HEAD", signal});
    const type = res.headers.get("content-type") ?? "";
    return res.ok && !type.includes("text/html");
  } catch {
    return false;
  }
};

/** Llegeix timestamps.json i dimensiona la composició a la durada real de la veu. */
const calculateMetadata: CalculateMetadataFunction<MathReelProps> = async ({props, abortSignal}) => {
  const res = await fetch(staticFile("audio/timestamps.json"), {signal: abortSignal});
  if (!res.ok) throw new Error("No trobo public/audio/timestamps.json (executa scripts/transcribe.py)");
  const timestamps = validateTimestamps(await res.json());

  let voiceFile: string | null = null;
  // El fitxer transcrit mana: evita desalinear timestamps i veu si hi ha veu.mp3 i veu.wav.
  if (timestamps.audio && (await exists(timestamps.audio, abortSignal))) {
    voiceFile = timestamps.audio;
  }
  if (!voiceFile) {
    for (const candidate of VOICE_CANDIDATES) {
      if (await exists(candidate, abortSignal)) {
        voiceFile = candidate;
        break;
      }
    }
  }

  // Durada completa de la veu (sense el límit de 80 s), tallada a l'última paraula
  const lastWordEnd = timestamps.words.reduce((m, w) => Math.max(m, w.end), 0);
  const tail = props.loopTailS ?? LOOP_TAIL_S;
  const seconds = lastWordEnd > 0 ? Math.min(timestamps.duration, lastWordEnd + tail) : timestamps.duration;
  return {
    durationInFrames: Math.max(1, Math.round(seconds * VIDEO.fps)),
    props: {...props, timestamps, voiceFile},
  };
};

const DEFAULT_PROPS: MathReelProps = {
  timestamps: {duration: 8, full_text: "", words: []},
  voiceFile: null,
  showSubtitles: true,
  captionPosition: "bottom",
  safeOverlay: false,
};

export const RemotionRoot: React.FC = () => (
  <>
    {/* V1: versió original (intacta) */}
    <Composition
      id="MathReel"
      component={MathReel}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 8}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={calculateMetadata}
    />
    {/* V2: imatge real al mòbil, descomposició sincronitzada, bucle recompost, ritme ràpid */}
    <Composition
      id="MathReel-V2"
      component={MathReelV2}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 8}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-Limit10: el límit, l'error 1/0 i CTA amb bucle perfecte */}
    <Composition
      id="Reel-Limit10"
      component={ReelLimit10}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 8}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-Interferencia: interferència destructiva i conceptes matemàtics */}
    <Composition
      id="Reel-Interferencia"
      component={ReelInterferencia}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 72}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-Socorrista: el socorrista i la llum (Llei de Snell + Principi de Fermat), bucle perfecte */}
    <Composition
      id="Reel-Socorrista"
      component={ReelSocorrista}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 58}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-Socorrista-V2: nova realització v2 (pantalla completa, personatges, zenitals), mateixa veu, bucle perfecte */}
    <Composition
      id="Reel-Socorrista-V2"
      component={ReelSocorristaV2}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 48}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-Socorrista-V3: V2 amb correccions (corre sobre l'arena, nedant tapat per l'aigua, sense cabra neó a les mates) */}
    <Composition
      id="Reel-Socorrista-V3"
      component={ReelSocorristaV3}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 48}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-ForquetaMicroones: per què una forqueta fa llamps al microones, estètica v2, bucle perfecte */}
    <Composition
      id="Reel-ForquetaMicroones"
      component={ReelForquetaMicroones}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 76}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-Microones12cm: per què en deim micro-ones si les seves ones fan 12 cm, estètica v2, bucle perfecte */}
    <Composition
      id="Reel-Microones12cm"
      component={ReelMicroones12cm}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 75}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-GTA6AiguaPart1: Física de l'aigua del GTA 6 (harmònica, interferència, Snell), clips reals + v2 */}
    <Composition
      id="Reel-GTA6AiguaPart1"
      component={ReelGTA6AiguaPart1}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 96}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-GTA6MirallsPart2: Òptica dels retrovisors del GTA 6 (Ray-Tracing, reflexió, miralls convexos) */}
    <Composition
      id="Reel-GTA6MirallsPart2"
      component={ReelGTA6MirallsPart2}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 107}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 1.0}}
      calculateMetadata={calculateMetadata}
    />
    {/* Reel-GTA6CabellPart3: Física del cabell del GTA 6 (Llei de Hooke, MHS infinit i amortiment) */}
    <Composition
      id="Reel-GTA6CabellPart3"
      component={ReelGTA6CabellPart3}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 88}
      defaultProps={{...DEFAULT_PROPS, loopTailS: 0.3}}
      calculateMetadata={calculateMetadata}
    />
    {/* Kit-Galeria: inspecció del kit v2 (escenaris, arquetips, cabra, subtítols). Només Studio. */}
    <Composition
      id="Kit-Galeria"
      component={KitGaleria}
      width={VIDEO.width}
      height={VIDEO.height}
      fps={VIDEO.fps}
      durationInFrames={VIDEO.fps * 30}
    />
  </>
);
