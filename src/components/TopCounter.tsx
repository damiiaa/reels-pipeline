import React from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";
import {COLORS, FONT_MONO, SAFE} from "../lib/tokens";

const fmt = (sec: number): string => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rest.toFixed(2).padStart(5, "0")}`;
};

/** Contador monoespaciat superior: temps actual / total. */
export const TopCounter: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top,
        left: SAFE.left,
        width: SAFE.width,
        textAlign: "center",
        fontFamily: FONT_MONO,
        fontVariantNumeric: "tabular-nums",
        fontSize: 40,
        letterSpacing: 2,
        color: COLORS.cyan,
        textShadow: `0 0 18px ${COLORS.cyan}88`,
      }}
    >
      {fmt(frame / fps)} / {fmt(durationInFrames / fps)}
    </div>
  );
};
