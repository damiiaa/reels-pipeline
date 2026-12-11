import React, {useMemo} from "react";
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {COLORS, SPRING_CONFIG, easeOutCubic} from "../lib/tokens";
import {Stage, STAGE} from "./Stage";

const N = 180;

/** Hook: el mòbil gira i la pantalla es desfà en una pluja de punts. */
export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const dots = useMemo(
    () =>
      Array.from({length: N}, (_, i) => ({
        sx: (random(`sx${i}`) - 0.5) * 340,
        sy: (random(`sy${i}`) - 0.5) * 700,
        ex: (random(`ex${i}`) - 0.5) * STAGE.width * 0.95,
        ey: (random(`ey${i}`) - 0.5) * STAGE.height * 0.8,
        delay: random(`dl${i}`) * 0.5,
        size: 6 + random(`sz${i}`) * 12,
        violet: random(`vc${i}`) > 0.7,
      })),
    [],
  );

  const rot = interpolate(frame, [0, 0.9 * fps], [0, 90], {extrapolateRight: "clamp", easing: easeOutCubic});
  const phoneOpacity = interpolate(frame, [0.5 * fps, 1.1 * fps], [1, 0.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Stage>
      <div style={{position: "absolute", left: STAGE.width / 2, top: STAGE.height / 2}}>
        <div
          style={{
            position: "absolute",
            width: 360,
            height: 720,
            left: -180,
            top: -360,
            border: `6px solid ${COLORS.cyan}`,
            borderRadius: 48,
            boxShadow: `0 0 40px ${COLORS.cyan}88, inset 0 0 40px ${COLORS.cyan}33`,
            transform: `rotate(${rot}deg)`,
            opacity: phoneOpacity,
          }}
        />
        {dots.map((d, i) => {
          const p = spring({frame: frame - Math.round((0.5 + d.delay) * fps), fps, config: SPRING_CONFIG});
          const x = d.sx + (d.ex - d.sx) * p;
          const y = d.sy + (d.ey - d.sy) * p;
          const color = d.violet ? COLORS.violet : COLORS.cyan;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: d.size,
                height: d.size,
                borderRadius: "50%",
                background: color,
                boxShadow: `0 0 ${d.size * 2}px ${color}`,
              }}
            />
          );
        })}
      </div>
    </Stage>
  );
};
