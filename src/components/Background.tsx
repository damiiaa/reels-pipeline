import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {COLORS} from "../lib/tokens";

/** Fons tècnic #07090E amb graella subtil que deriva lentament. */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = (frame * 0.25) % 60;
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg}}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${COLORS.grid} 2px, transparent 2px), linear-gradient(90deg, ${COLORS.grid} 2px, transparent 2px)`,
          backgroundSize: "60px 60px",
          backgroundPosition: `${drift}px ${drift}px`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(139,92,246,0.04) 2px, transparent 2px), linear-gradient(90deg, rgba(139,92,246,0.04) 2px, transparent 2px)",
          backgroundSize: "240px 240px",
          backgroundPosition: `${drift * 4}px ${drift * 4}px`,
        }}
      />
      <AbsoluteFill
        style={{background: "radial-gradient(ellipse at 50% 40%, transparent 35%, rgba(0,0,0,0.55) 100%)"}}
      />
    </AbsoluteFill>
  );
};
