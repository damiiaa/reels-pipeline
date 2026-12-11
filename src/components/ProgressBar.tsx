import React from "react";
import {interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {COLORS, SAFE} from "../lib/tokens";

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top + 64,
        left: SAFE.left,
        width: SAFE.width,
        height: 8,
        borderRadius: 4,
        background: "rgba(255,255,255,0.08)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${p * 100}%`,
          height: "100%",
          background: `linear-gradient(90deg, ${COLORS.violet}, ${COLORS.cyan})`,
          boxShadow: `0 0 14px ${COLORS.cyan}`,
        }}
      />
    </div>
  );
};
