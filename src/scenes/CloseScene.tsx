import React from "react";
import {spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Katex} from "../components/Katex";
import {COLORS, FONT_MONO, SPRING_CONFIG} from "../lib/tokens";
import {Stage} from "./Stage";

/** Tancament en bucle: A·B ≠ B·A i el mòbil torna a girar. */
export const CloseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame, fps, config: SPRING_CONFIG});
  const pulse = 1 + 0.03 * Math.sin(frame * 0.2);
  return (
    <Stage label="PER AIXÒ…">
      <div style={{position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 80}}>
        <div style={{transform: `scale(${(0.6 + 0.4 * pop) * pulse})`, opacity: pop, filter: `drop-shadow(0 0 30px ${COLORS.violet})`}}>
          <Katex latex={"A\\cdot B\\neq B\\cdot A"} size={100} color={COLORS.violet} panel />
        </div>
        <div style={{fontFamily: FONT_MONO, fontSize: 40, color: COLORS.muted, opacity: pop}}>↻ bucle</div>
      </div>
    </Stage>
  );
};
