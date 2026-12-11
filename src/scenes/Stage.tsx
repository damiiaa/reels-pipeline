import React from "react";
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {COLORS, FONT_MONO, SAFE, SPRING_CONFIG, SUBTITLE_BAR_HEIGHT} from "../lib/tokens";

/** Zona útil per a les animacions: entre la barra de progrés i els subtítols. */
export const STAGE = {
  top: SAFE.top + 120,
  bottom: SAFE.bottom + SUBTITLE_BAR_HEIGHT + 40,
  left: SAFE.left,
  width: SAFE.width,
  height: 1920 - (SAFE.top + 120) - (SAFE.bottom + SUBTITLE_BAR_HEIGHT + 40),
} as const;

export const Stage: React.FC<{label?: string; children: React.ReactNode}> = ({label, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const chip = spring({frame, fps, config: SPRING_CONFIG});
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: STAGE.top,
          left: STAGE.left,
          width: STAGE.width,
          height: STAGE.height,
        }}
      >
        {children}
      </div>
      {label ? (
        <div
          style={{
            position: "absolute",
            top: STAGE.top,
            left: STAGE.left,
            fontFamily: FONT_MONO,
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: 3,
            color: COLORS.amber,
            border: `2px solid ${COLORS.amber}`,
            borderRadius: 12,
            padding: "6px 18px",
            transform: `translateY(${(1 - chip) * -30}px)`,
            opacity: chip,
          }}
        >
          {label}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
