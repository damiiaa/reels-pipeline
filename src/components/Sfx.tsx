import React from "react";
import {Html5Audio, Sequence, staticFile, useVideoConfig} from "remotion";
import type {ResolvedSfx} from "../lib/types";

/** Durada màxima (s) reservada a cada clip d'efecte (el més llarg dura 0.4 s). */
const SFX_WINDOW_S = 0.6;

/** Dispara cada SFX exactament al fotograma on comença la seva paraula clau. */
export const Sfx: React.FC<{cues: ResolvedSfx[]; volume?: number}> = ({cues, volume = 0.8}) => {
  const {fps} = useVideoConfig();
  return (
    <>
      {cues.map((cue, i) => (
        <Sequence
          key={`${cue.file}-${i}-${cue.time}`}
          from={Math.round(cue.time * fps)}
          durationInFrames={Math.ceil(SFX_WINDOW_S * fps)}
          layout="none"
        >
          <Html5Audio src={staticFile(`sfx/${cue.file}.wav`)} volume={volume} />
        </Sequence>
      ))}
    </>
  );
};
